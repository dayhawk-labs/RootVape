# Expanded hardware catalog — 0.12.1

Reviewed 2026-11-10. This patch extends the 0.12 hardware-selection milestone. Recipe schema is v13; the application uses semantic version 0.12.1.

## Catalog and evidence

| Choice | Source and meaning | Implementation |
| --- | --- | --- |
| 16 mm coil | IO Hornet maker FAQ explicitly describes direct 16 mm heating and 20/25 mm adapters | Main quick choices now show 16/20/25/30 mm. Selecting 16 sets body OD to 16 minus entered diametral allowance; the parser supports smaller bodies |
| 35/40 mm coils | D-Nail Go-Coil sells these larger e-nail classes, with different heater styles | Advanced size studies. Size never guesses heated length, shape, base opening, pinout or controller compatibility |
| 10/14 mm compact diffuser families | IO Hornet maker listing advertises both nominal diffuser sizes | Straight female socket studies, independent from male injector tapers. No IO drawing or interchangeable brand fit is claimed |
| 12 mm straight stem | Maker customization requested in project feedback | Explicit **custom study**; no manufacturer citation or universal-standard claim |
| 23 mm diffuser | TIODW retail listing explicitly sells a 23 mm diffuser / 25 mm coil head | Nominal family with retail provenance clearly labeled. No manufacturer mating drawing or Screwball compatibility inferred |
| Existing sizes | [0.12.0 research](HARDWARE_INTERFACES_0120.md) | 20/25/30 mm coils, 14/18.8 mm injector studies and 22 mm diffuser remain available |

The compact sockets start with nominal bowl/stem OD 10, 12 or 14 mm, plus 0.3 mm total diameter allowance, 8 mm engagement and air bores 6, 8 or 10 mm respectively. The 22/23 mm sockets use the same allowance/depth and air bores 12/14 mm. These depths, bores and allowances are RootVape study choices, not dimensions published by the referenced makers. They are all editable under Advanced. References establish that a nominal family exists; they do not supply its complete mating surface.

## Actual CAD and exact controls

For a diffuser, `socket ID = mating bowl OD + total diameter allowance`. The nominal diameter and allowance are stored separately; each side gets half the gap. Selecting an injector uses its male taper instead. Top and bottom retain independent values.

**Thin wall** skirts use socket ID plus twice the shell wall thickness. A full seating plate joins them to the head. **Body width** retains the old construction when the body is larger than the socket: older exports stay reproducible. This matters for small sockets; filling the entire skirt to a much wider body wastes metal and can obstruct an axial coil's bottom opening.

The parser preserves a stop shoulder inside each socket. Manufacturing checks separately compare its radial seating width with the supplier guideline; passing the parser's geometric minimum is not a manufacturing pass. Warning guidance points to the correct end's Advanced air bore/mating diameter controls. All new numeric fields have help text and calculated geometric bounds. **Custom dimensions** directly opens that end's Advanced controls.

## Coil shape and assembly

Size and shape are independent selections:

- **Barrel:** the existing rigid open-tube bore and contact-length model.
- **Axial:** adds a bottom-opening envelope. The user must measure the clear opening through the bottom spiral; zero means unmeasured and blocks head/shell export. Choosing Axial opens Advanced automatically. A narrow opening also blocks export even when the main bore clears.
- **Other/custom:** preserves the bore/contact checks and explicitly requires manual shape review. It cannot receive a passed coil-envelope result merely because the cylindrical bore fits.

For bottom entry, the axial opening must pass the complete bowl-port envelope plus entered clearance. For top entry, the base must also traverse the upper features and body. The sweep assumes a rigid coil and straight axial insertion. Custom/split assembly remains unverified and does not generate a removable port or split coil.

Axial base depth is measured below the lower edge of the heated band. The app reports `exposed connection length = port length + lower flange contact loss − base depth`, clipped to zero for display. That is not a proof that the bowl body clears the real coil. No spiral wire, leads, bowl body, deformation, electrical behavior or heat transfer is simulated by this fit model.

## Tested starting recipe and validation

Final release checks: **587 tests passed across 21 files**, the production build passed, and all **ten** promoted starting recipes cleared the automatic Fine manufacturing/density gate. The live browser also generated and downloaded a Fine 3MF with the new axial and socket settings intact.

The new **16 mm compact injector** starter uses a 15.8 mm body, a nominal 16 mm barrel-coil bore with 0.2 mm total diameter clearance, a 14 mm injector study and helical honeycomb passages. It measures **47.5226% core metal** on the Fine mesh and clears the same automatic wall, powder, dimensional and topology gate used by the application. The other nine promoted starters retain their geometry and clear their gates. Supplier/material, support/removal, hot fit, flow and physical qualification reviews remain.

`tests/expandedHardware.test.tsx` covers exact socket occupancy, real clearance changes, thin skirts, migration of a recorded v12 Fine mesh, invalid schemas, socket-seat warning classification, axial collisions/export blocking, connection exposure, custom-shape review and 3MF round trips. A 7×7×3 matrix builds every selectable top/bottom family in fused, separate-core and shell-only output and verifies closed, connected parts and capped sections. These matrix builds are topology checks, not 147 manufacturing approvals.

`npm run review:presets` runs full Fine supplier screens and density gates on all ten promoted starters. `npm run review:hardware-expanded` generates actual meshes, sections and full bounded scans for seven expanded examples. Six examples clear the automatic screen; the 35 mm example retains a powder-route warning. The large size studies are not promoted print recipes and no threshold is relaxed to pass them.

![Actual Fine meshes and sections for compact and larger socket examples](images/expanded-hardware-0121.png)

The [raw expanded evidence](expanded-hardware-screening-v0121.json) records the complete recipes, measurements, fit results, raw findings and required reviews.

Browser QA loaded the new 16 mm starter, selected Axial, verified that both an unmeasured opening and a too-small opening block export, then selected a 10 mm bottom diffuser and 14 mm top injector. Custom dimensions opened Advanced directly. Changing socket allowance changed the displayed ID and rebuilt the real head; an out-of-range draft disabled export and current metrics, and Escape restored the committed value. A downloaded Fine 3MF preserved the 14 mm coil opening, 10.3 mm bottom socket and top injector in schema v13.

This browser did not provide WebGL. Interface/export behavior was tested live; model appearance was inspected using the actual-mesh CPU renders above. A physical mobile-device session was not available; the existing responsive sheet and touch-slider protections remain in place.

![Browser controls alongside actual Fine mesh output](images/expanded-proof-0121.png)

## Saved projects and scope limits

v1–v12 projects migrate with zero added socket allowance, body-width skirts and the previously assumed open-tube coil model. Their numeric dimensions and actual head geometry are preserved. Select Axial and enter measurements if the real coil has a bottom spiral. A recorded v12 mixed-ended head is rebuilt in regression tests and its native volume remains unchanged. Current project files, autosave, geometry identity, 3MF metadata, STL packages and manufacturing notes carry the new dimensions.

The added controls define starting geometry; measured brand profiles and physical fit coupons remain the next validation step. The 12 mm custom and 23 mm retail-based options are labeled accordingly. Core-only retrofit meshes remain independent of either bowl port and coil shape; retention still needs a separately verified solution.
