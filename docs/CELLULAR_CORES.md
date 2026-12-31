# Cellular cores and continuous preview — 0.6

Revision 0.6 adds crossflow honeycomb and Schwarz diamond to the existing fin, gyroid and channel families. Both generate actual CAD geometry for fused and independent print outputs. They are design candidates, not thermally optimized or qualified hardware.

![Fine generated core meshes, inlet / oblique / solid section](images/cellular-v06.png)

These CPU ray-traced images use the actual fine meshes, including the connecting rim on independent cores. Rows show inlet, oblique and capped half-solid sections. Open passages remain empty. The outer rim hides much of the internal structure in an assembly view, so section inspection matters.

## Crossflow honeycomb

Hexagonal cells run along the core. Staggered transverse windows join neighboring cells internally; they are not holes through the head housing. Total axial twist rotates the cell section and the window cutters follow the local wall orientation. Zero opening setting closes the lateral windows, retaining the axial cells.

| Control | Geometric effect |
| --- | --- |
| Pattern scale | Center-to-center cell spacing, 4–12 mm |
| Cell wall thickness | Nominal shared wall thickness; limited to 40% of spacing before CAD |
| Crossflow openings | Zero closes windows; positive settings grow diameter from 0.8 mm to half the spacing |
| Cell twist | Actual bottom-to-top rotation, −180° to +180° |
| Pattern seed | Repeatable grid rotation around the central three-wall junction |
| Core sleeve wall | Peripheral rim thickness for an independent core |

Windows are staggered over three heights within repeating axial bands. Their cutters stay inside the peripheral rim. The central wall junction keeps metal through a narrowed bowl stem. The independent connecting rim is part of the extruded section; it is not a second coincident cylinder.

The axial void section is clipped to its air envelope, eroded by 0.4 mm and dilated by 0.4 mm. This closes narrow rim fragments and rounds cell corners by adding metal. Offset contours receive 0.001 mm simplification before extrusion to remove tiny numeric segments. This is a construction rule; it does not establish a global 0.8 mm minimum passage or a qualified powder-removal route after twist, clipping and window cutting.

![120 degree honeycomb twist, section view](images/honeycomb-twist-v06.png)

## Schwarz diamond

The diamond family is a thickened periodic nodal approximation, not an exact minimal-surface solver. With coordinates scaled by `k = 2π / cellSize`, its field is:

```
g = sin(x) sin(y) sin(z) + sin(x) cos(y) cos(z)
  + cos(x) sin(y) cos(z) + cos(x) cos(y) sin(z)
metal: abs(g) < density
```

Cell size and density threshold control the sampled sheet. Its curved passages split and rejoin in three dimensions. Density is not porosity or a measured wall thickness. This family does not expose the fin twist/seed controls, which have no effect on this construction.

An independent diamond uses a peripheral sleeve; an extended stem also receives a neck sleeve. The sampled pattern is clipped inside the sleeves with positive overlap to avoid coincident faces at Float32 export. Strict connected-body, edge-orientation and signed-volume gates remain in force. Exactly zero-area export triangles are omitted; no nonzero-area face is discarded to make a failed check pass.

## Previous-model ghost

The last valid result is retained with its own design snapshot. When the current recipe has no valid result, the viewer draws that previous mesh with a neutral transparent material, depth writing disabled, and the **Previous model shown** status. Orbit/pan/zoom remain intact. The previous model is also retained after failure or cancellation for reference; invalid results never replace the valid history.

The ghost is display-only. Current dimensions/statistics, screening reports and prepared downloads do not borrow its data. Export remains gated until the current recipe has a valid result. There is no ghost before the first valid build.

![Rebuild status, captured in the browser with WebGL unavailable](images/ghost-state-v06.jpg)

All 199 automated tests pass, along with the production build. Live browser checks verified the pending-state label, blank current measurements, disabled export, new profile selection and profile-specific controls. This environment disables WebGL: live GPU transparency/orbit and physical-phone gesture acceptance remain pending. Geometry review uses actual fine meshes through the reproducible CPU renderer.

## Research and next development priorities

The objective is useful heat transfer at an acceptable draw resistance. More surface and stronger flow deflection do not establish better performance by themselves. These primary sources motivate comparison, not a performance claim for RootVape:

- Kong, Zhang and Liu, *Convective heat transfer enhancement by novel honeycomb-core in sandwich panel exchanger fabricated by additive manufacturing* (2019), [publisher record](https://www.sciencedirect.com/science/article/pii/S1359431119345867), DOI 10.1016/j.applthermaleng.2019.114408. The record describes channels merging and dividing along the flow direction; full text was unavailable during this revision.
- Rathore et al., *Flow Characterization in TPMS based Porous Geometries: Part 1 — Hydrodynamics* (2022), [author preprint](https://arxiv.org/abs/2205.03591). Compares permeability and inertial drag across Diamond, I-WP, Primitive and Gyroid geometries and porosities.
- Jung and Torquato, *Fluid Permeabilities of Triply Periodic Minimal Surfaces* (2006), [author preprint](https://arxiv.org/abs/cond-mat/0603394). Examines different permeability/surface-area tradeoffs and periodic nodal approximations; its ideal periodic media are not this device.

Recommended order:

1. **Graded density:** vary cell size or sheet thickness radially and axially. Compare stronger metal conduction near the heated shell with more open central passages; expose gradients as geometry controls without claiming an optimum.
2. **Louvered pinecone/gill structures:** staggered overlapping fins with adjustable tilt and spacing, alternating deflection and access from both ends. Compare against the current continuous twisted fins.
3. **Bone-like trabecular networks:** a connected, filleted strut network with controlled node spacing and explicit void access. Avoid decorative random foam and disconnected islands.
4. **Fair comparisons:** save two variants and compare core metal volume, exposed area, through-flow constrictions, support access and estimated fabrication cost under equal envelope and material constraints. Do not compare total shell-plus-core area as though it were useful heat-transfer area.
5. **Benchmarks:** fixed-flow pressure-drop tests and outlet-air temperature/recovery measurements at a measured coil input. Use these to validate later CFD; do not present animated streamlines as solved flow.

New recipes use schema v6. Version 1–5 imports preserve existing parameters, including v5 twist. As before, imported pre-0.5 fin selections regenerate using the revised fin algorithms.

`npm run render:patterns -- <output-directory> honeycomb diamond` recreates the cellular review meshes and PNGs. All images are CAD renderings, not generated concepts. Tests include four starters in fused/separate modes, independent STL reopening, fine 3MF with/without bowl stems, real lateral-window rays at opposite twists, axial bores, recipe migration, profile-specific reports and previous-valid-result history.
