# Hardware selection and reversible heads — 0.12.0

Reviewed 2026-11-09. Scope: beginner mechanical size choices, exact Advanced controls and independently generated top/bottom interfaces. These are dimension starts, not brand-qualified fit profiles or newly certified print recipes.

## Research and implemented choices

Manufacturers document these families. Public sales-volume data was not found, so “most popular” is not a defensible ranking. We prioritize established 20/25 mm coil classes and 14/18 mm injector / 22 mm diffuser families; 30 mm is a separate XL option.

| Quick choice | Published evidence | Modeled starting dimensions (mm) |
| --- | --- | --- |
| 20 mm coil | CH FlowerPot 20 mm coil; PHASE3 ZXL | Nominal clear ID 20; head OD = ID minus entered total diameter clearance |
| 25 mm coil | CH Mary/Jane/Zenleaf coil; Vapvana Hot Hole | Nominal ID 25; same clearance rule |
| 30 mm XL coil | Qaroma/Taroma XL coil | Nominal ID 30; not a claim of XL wrap/lead compatibility |
| 14 mm injector | CH Swift 14 mm male head; [DWK joint dimensions](https://www.dwk.com/na/technical/jointed-glassware) | Mating Ø14.5, tip Ø13.5, length 10, bore Ø10.3 |
| 18 / 18.8 mm injector | CH Pulse 18 mm male head; [DWK joint dimensions](https://www.dwk.com/na/technical/jointed-glassware) | Mating Ø18.8, tip Ø17.8, length 10, bore Ø14.6 |
| 22 mm diffuser | CH 22 mm diffuser; matching bowl OD .865 inch | Female socket ID 22.3, engagement 8, shoulder air bore Ø12 |

The short injectors are our 1:10 diametral taper studies, inferred from published laboratory-glass dimensions. They are not copies of Swift/Pulse drawings or full-length certified glass joints. DWK lists 14/23 as 14.5→12.2 over 23 mm and 19/26 as 18.8→16.2 over 26 mm. The modeled bores leave 1.6 mm nominal radial wall at either injector tip. The 22.3 mm socket adds a chosen 0.3 mm diametral allowance around the 22 mm bowl family; finish/tolerance/hot fit can require more. Bore size is clamped to leave a shoulder within the current shell.

The bowl's water-pipe joint is a different dimension from its heater interface. Do not infer a 14/18 mm heater socket from a bowl's rig joint. No unsupported proprietary Screwball mating diameter was added. No controller, pinout or electrical compatibility is implied. A nominal coil class does not establish its measured clear bore, heated length or lead geometry.

## User flow and implementation scope

1. Choose a tested starting recipe as before, or select retrofit output first.
2. Under **Envelope**, choose heating setup and a coil class. The body is sized for the entered clearance and heated length, including obstructing seat/stop heights. Bowl choices and core pattern stay independent. Measured coil ID, heated length, installation route, body and retention dimensions are under **Advanced coil and envelope settings**.
3. Under **Bowl interfaces**, select the bottom and top separately. Top can stay **Open inlet**, use another size of injector, or use a diffuser. Advanced controls retain exact mating/tip diameter, engagement and bore. The top adds independent seating-shoulder thickness and airflow space.
4. Rebuild and run Print checks. Changing a hardware size changes geometry; it does not inherit a starting recipe's previous screening result.

The shared port solid is mirrored for the upper end. Each seat is actual metal with an open bore; the top seat occupies the top of the body/collar and reserves clear space below it. The core ends below that space. Total head bounds include the upper port. There is no fake viewport attachment, disconnected solid or upper plate fused through the core. Existing bottom extension remains bottom-only; symmetric core stems are outside this milestone.

Wireless installation remains bottom-entry. Wired designs expose top/bottom/custom installation under Advanced. Checks compare both actual end envelopes, the head OD, entered clearance and the usable straight contact length. Overlapping upper stops are counted once. An oversized socket can block a small coil even if the body fits. The app reports this and blocks full-head/shell export; choosing custom assembly does not manufacture a removable port or split coil.

Retrofit core-only meshes ignore both port assemblies. Independent core retention is still a separate requirement. Saving, undo/redo, local autosave, recipe schema, geometry fingerprints, complete STL/3MF bodies, manufacturing notes and export reports include the new top settings. Schema v12 opens v1–v11 projects with the new port disabled and their old dimensions intact.

## Verification and remaining work

Final release verification: **395 tests passed across 20 files**; `npm run build` passed; all **nine** existing starting recipes cleared their automatic Fine screen. Application package, lockfile and shared version are 0.12.0; recipe schema is v12.

`tests/hardwareInterfaces.test.tsx` exercises nominal choices, one-end independence, taper/wall dimensions, migration, exact controls, real shoulder/bore ray tests, mesh closure/connectivity, capped sections, coil conflicts, overlapping-stop accounting, core-only independence and 3MF round trips. A 3×3×3 matrix covers all quick top/bottom families in fused, separate and shell output. Actual channel polylines start in the upper throat and reach the lower throat; this remains a zero-width route test, not CFD.

`npm run review:hardware` generates Fine meshes, actual mesh renders and full bounded manufacturing reports for three mixed-ended examples. `npm run review:presets` independently rechecks all nine existing starting recipes; hardware options are not substituted for those recipes. Sampled thickness and powder restrictions are retained when a changed hardware/core combination fails. Source dimensions are not used as an excuse to suppress an actual finding.

All nine existing starting recipes clear the automatic Fine screen after the change. The mixed-ended examples deliberately show that a mechanically fitting choice can still need core or junction work:

| Fine example, bottom / top | Nominal coil | Automatic result |
| --- | --- | --- |
| 22 mm diffuser / 14 mm injector | 30 mm XL | Clear automatic screen; fabrication reviews remain |
| 18 mm injector / 22 mm diffuser | 25 mm | Sampled 1.089 mm thin spot; needs attention |
| 14 mm injector / 18 mm injector | 25 mm | Sampled 1.377 mm thin spot; needs attention |

These are examples, not additional promoted starting recipes. The [raw evidence](hardware-screening-v0120.json) includes the dimensions, scanned location, raw findings and required reviews. No scan threshold was relaxed to clear a new connection.

![Actual Fine meshes: complete bodies and capped sections](images/hardware-dual-0120.png)

Browser QA selected a 25 mm coil, an 18 mm bottom injector and a 22 mm top diffuser, opened Advanced controls, entered an invalid bore and verified disabled export/hidden current metrics, then restored it with Escape. The browser generated and downloaded a real 3MF; its embedded project preserves both ports in schema v12, and its manufacturing report describes a Fine mesh. This browser had no WebGL, so model appearance was inspected with the actual-mesh CPU renders above rather than inferred from an empty canvas. Mobile layout continues to use the existing responsive sheet; a physical mobile-device session was not available in this pass.

![Browser controls and actual-mesh inspection; the render panels are CPU output](images/hardware-proof-0120.png)

Further work: measure specific coils/bowls, add verified brand profiles with provenance, print fit coupons, agree a support/removal plan with a supplier, qualify hot fit, compare both draw directions, and build positive core capture for independent parts. Real flow balance, cleaning, material suitability, strength and thermal performance need physical evaluation.
