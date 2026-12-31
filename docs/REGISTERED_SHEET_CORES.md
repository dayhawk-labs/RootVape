# Future fabrication: registered sheet cores

Development note requested by the project owner. This is planned work, not an available export or a claim that a current additive mesh can be cut as-is. Finish the additive workflow first.

A core could be assembled from tens of thin metal sheets. Each sheet would carry a planar honeycomb, dendritic, radial or other pattern. Alternating offsets and rotations could make a three-dimensional flow path after stacking. Flat CNC milling, laser cutting and potentially other sheet processes could produce these profiles without metal powder-bed printing.

Two or three registration rods would run through matching holes in the sheets. A deliberately asymmetric hole arrangement should prevent accidental rotation or reversal. Rods, spacers and end capture need their own dimensions and must be accounted for in the airflow geometry. Registration alone does not retain a core safely in a head.

## Additive prerequisites

1. Stable parameter contracts, connected solids and verified STL/3MF reopening.
2. Explicit minimum metal and air-gap construction rules, supported by scans and supplier review.
3. Working independent-core dimensions and a specified retention/assembly strategy.
4. Measured thermal and pressure-drop comparison against a reference core.

## Later implementation phases

1. **Feasibility coupons:** select a sheet process and alloy with a supplier. Establish actual sheet gauges, kerf/tool diameter, minimum web and slot widths, burr removal, flatness and finishing. Compare different stack contacts and rod arrangements before designing a production head.
2. **Slice representation:** introduce an ordered list of planar metal contours, sheet thicknesses, gap spacers and registration geometry. Support alternating A/B patterns explicitly. Slicing an additive solid at a few heights is not an adequate substitute for this manufacturable representation.
3. **Process-specific checks:** protect small loose islands, minimum ligaments around rod holes, internal corner/tool radii, sheet handling and cut access. Validate net airflow area including rods and spacers. Model stack-height tolerance, expansion and clamping.
4. **Fabrication package:** export unit-labelled DXF/SVG contours, a numbered stack/rotation map, rod and spacer drawings, a bill of materials and assembly instructions. Add nesting only after individually correct parts are established.
5. **Physical evaluation:** compare thermal contact across sheets, draw resistance, bypass around the stack, cleaning between layers, burr/particle removal, hot cycling and end retention with the additive baseline.

Avoid assuming sheet contact acts like a fused metal core. Seams, fasteners, oxide layers, burrs and clamp forces change both heat transfer and cleaning. A stacked-sheet fabrication mode should have its own presets, checks and evidence rather than inheriting additive approval labels.
