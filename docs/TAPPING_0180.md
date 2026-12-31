# RootVape 0.18.0 — tap-ready handle mounts and rooted-growth mark

**Handle mount → Thread standard** selects a cutting-tap plan. The model prints an undersized, flat-bottom pilot in a flat-faced mounting pad. Final drilling and tapping happen after printing. Helical thread geometry is not printed.

## Selectable thread starts

| Option | Major diameter | Pitch | Pre-tap drill start | Purpose |
|---|---:|---:|---|---|
| #10-24 UNC-2B RH | 4.826 mm | 1.058333… mm | #25 / 3.7973 mm | Documented common handle / heatsink mount family |
| M4 × 0.7-6H RH | 4 mm | 0.7 mm | 3.3 mm | Metric option; original project thread size |
| M5 × 0.8-6H RH | 5 mm | 0.8 mm | 4.2 mm | General metric option |
| M6 × 1.0-6H RH | 6 mm | 1 mm | 5 mm | General metric option |
| #10-32 UNF-2B RH | 4.826 mm | 0.79375 mm | #21 / 4.0386 mm | General fine-thread alternative |
| Custom | Editable | Editable | Editable | Measured hardware and tool-specific plan |

These are dimensional starts, not blanket accessory compatibility claims. For a heatsink adapter, match its head-side male thread; its handle-side thread may differ. Measure screw protrusion, seating shoulder/face and required engagement. The app does not generate the external handle or heatsink.

Manufacturer specifications document the #10-24 ecosystem. Product names and retailer/manufacturer links are not added to the app or this repository. Technical checks use cutting-tap ranges published by OSG and Guhring. Forming taps and thread inserts need different bore dimensions and are outside this preset workflow.

## Stock and tool-depth policy

Selecting a standard grows the mounting features as needed. On a thick ring it adds a local cylindrical pad with a flat outer face, instead of extending the entire ring to the pad projection. The ring/coil-contact logic is retained, and the existing core top is preserved where the available inlet-setback range permits it.

- Full-thread depth starts at **1.25 × major diameter**, rounded up to 0.1 mm. This is an editable planning choice, not a strength calculation.
- Default tap runout is **2.5 pitches** beyond full threads. A two-pitch lower guard remains for an explicitly selected bottoming tool; a longer tool lead requires a larger allowance.
- Default drill point is **118° included angle**. Its extra penetration is `drillDiameter / (2 × tan(angle / 2))`. Full-diameter drilled depth is full-thread depth plus runout; total penetration adds the point length. A 180° setting represents a flat-ended tool.
- The printed pilot starts **0.4 mm diametrally below the drill after the selected hole-size allowance**. Export requires at least 0.15 mm remaining diametral cleanup stock after that allowance. This is a policy guard; inspect the real printed hole.
- The finished-thread wall target defaults to **2 mm** and also respects the selected supplier feature minimum. Two published size allowances are reserved conservatively around/behind the finished thread. Nominal pad sides, ring height and backing are checked separately.
- Tap-ready export is blocked for insufficient stock, insufficient depth, insufficient remaining ligament or unspecified metal/size data. The export panel identifies the finding and opens the thread settings. Custom/advanced dimensions remain available.

For the 20 mm #10-24 example, the printed pilot is Ø3.0973 × 9.9 mm. The plan calls for drilling Ø3.7973 mm to 8.7458 mm full-diameter depth, with a 118° point reaching about 9.8866 mm, then cutting 6.1 mm of full thread. The pad retains about 2.0 mm minimum planned ligament after the 0.6 mm two-surface reserve. All dimensions are in original CAD coordinates.

![Actual Fine section and intended machining envelope](images/tapping-0180.svg)

## Manufacturing and material limits

The selected supplier profile supplies the alloy label, feature reference and published size allowance. A material name does not establish the printed hole’s actual size, location, hardness or finished strength. Tapping access, alloy condition, tool selection, fixturing, thread gauging, screw bottoming, deburring, chip removal and hot handling still require fabricator/physical review. A positive stock check is not thread-stripping or handle-load qualification.

The complete prepared STL ZIP and 3MF include `handle-machining.json` and `handle-machining.txt`. The record carries the thread callout, actual selected metal, face datum, inward tool direction, printed pilot, full-thread depth, runout, drill tip and tolerance budget. Packaged 3MF translations are separately recorded in `print-placement.json`. Legacy records explicitly say that machining allowances are unplanned; computed tap-ready defaults are not exported as legacy machining instructions.

## Starting points and regression scope

The twelve complete-head examples for **16, 20 and 25 mm coils** use #10-24 tap-ready pads and clear the same full Fine manufacturing gate as the app. Core density stays within 45–55% and the core’s absolute top is retained. Five standard thread choices were also built and screened on an actual 20 mm head; each has valid geometry, a clear stock budget and no automatic gate findings in that study.

The four 30 mm examples and the three older pattern studies retain their original pilot geometry and show **Legacy pilot**. Extended 30 mm pad studies produced powder-screen findings, including findings at other raster resolutions. Enlarging the pilot or changing core scale/density did not provide a consistently qualified replacement, so those shapes were not promoted. Their thread selector remains available for custom studies, with the real print findings visible. All 21 offered starting points retain a clear Fine gate; no gate or powder threshold was relaxed.

Schema 18 stores preparation mode and the new machining fields. Files from earlier schemas default to legacy mode and retain their original physical pilot/mount geometry. Metric and imperial labels are inferred from exact major/pitch matches; custom values retain a custom callout rather than being mislabelled as a metric thread.

[Measured plans, offered recipes and withheld studies](data/tapping-0180.json).

## Logo

The new filled mark combines two leaves with three roots. It retains the forest/leaf palette and EntExchange byline, works in one colour, and uses the same paths in the header, app icon, standalone mark and wordmark. The size review covers 16/24/32/48/80 px uses. The icon and standalone mark have no font dependency; the wordmark keeps the interface’s sans-serif stack.

![RootVape logo size and colour review](images/logo-0180.svg)

## Reproduce

```sh
npm ci
npm test
npm run review:handles
npm run review:presets -- .local-renders/presets-0180 --no-renders
npm run review:airflow -- .local-renders/airflow-0180 --all --catalog
npm run render:handles
npm run render:brand
npm run check:ui-assets
npm run build
```

Tests cover migration, each thread’s sizing, all common example routes, actual pilot-floor rays, surrounding-metal samples, stale/invalid stock rejection and both export packages. DOM checks cover metric/custom selection and detailed controls. Actual vector sections and logo variants are rasterized for inspection. Live browser/mobile acceptance remains pending.

Engineering references reviewed 2026-11-10:

- [OSG #10-24 cutting-tap dimensions/range](https://osgtool.com/2885405/)
- [OSG #10-32 cutting-tap range](https://osgtool.com/1208800/)
- [OSG M4 × 0.7 modified-bottom tap](https://osgtool.com/1105100208/)
- [OSG M5 × 0.8 cutting-tap range](https://osgtool.com/511/)
- [OSG M6 × 1 modified-bottom cutting tap](https://osgtool.com/2991001/)
- [Protolabs metal-thread post-machining guidance](https://www.protolabs.com/resources/blog/threading-and-inserts-for-3d-printing/)
