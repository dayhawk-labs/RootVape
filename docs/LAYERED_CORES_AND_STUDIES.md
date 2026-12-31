# Layered cores, measured geometry and reference studies — 0.7

This document records the 0.7 construction and study methods. In 0.8, optional bowl protrusions were replaced by internal outlet extensions; see [current controls and migration](MOBILE_WORKFLOW.md). The measurement/study definitions below remain applicable.

Revision 0.7 adds a permanent Ghost view, pinecone louvers, an offset stacked honeycomb, core-specific measurements and an editable heat/draw reference study. Recipes use schema v7; v1–v6 imports receive a 5 mm layer pitch and the default study inputs. Existing geometry controls are preserved.

![Actual fine meshes: pinecone scales and stacked honeycomb](images/layered-sections-v07.png)

## Pinecone louvers

Each scale is a closed, curved sheet solid. Scale width grows away from an annular spine, with a rounded outer silhouette. Neighboring rows are staggered by half a sector; Row twist adds a total angular advance from the first row to the last. The open spine connects an independent core without an exterior sleeve hiding the scales.

| Control | Effect |
| --- | --- |
| Pattern scale | Circumferential scale count, bounded to 5–14 per row |
| Scale thickness | Nominal modeled sheet-normal thickness; capped at 45% of layer pitch |
| Scale flare | Tilt from 15° to 55° as the control moves from zero to one |
| Layer pitch | Axial spacing of scale roots, 3–12 mm |
| Row twist | Total additional row rotation, −180° to +180° |
| Pattern seed | Repeatable rotation around the spine |

The optional bowl stem uses its own narrow scale rows. Their entire scale solids are clipped to the neck diameter; full-radius rows start above the main-core base. This prevents disconnected outer scale tips where the narrow stem meets the wider core.

Scale thickness and tilt are construction dimensions. Low-angle scales can require supports, and clipped tips, overlapping scales, inaccessible supports and powder routes still need supplier review. No self-supporting or thermally optimal claim is made.

## Stacked honeycomb

This is an alternating center-to-junction honeycomb sweep. With side length `s = cellSize / √3`, offset `v`, layer pitch `p`, and height `z` measured from the core bottom:

```
xShift(z) = s × v × (0.5 − 0.5 cos(πz/p))
```

At `z = 0`, the grid is aligned. At `z = p` and full offset, each center advances by one hex side length to a preceding layer's junction. At `z = 2p`, it returns. The transition is smooth instead of sealing cells with abrupt horizontal plates. Cell twist rotates the entire laterally shifted section along Z.

Layer offset zero gives aligned cells; one gives full center-to-junction displacement. Layer pitch sets the distance between alternating planes. Cell wall thickness remains a horizontal construction dimension: tilted walls can be thinner along their normal, and the screening report includes a conservative slope-adjusted nominal comparison. It is not a measured global minimum.

An independent stacked core uses a continuous external connecting rim. The warped lattice overlaps that rim, and an optional neck sleeve connects material in a narrowed bowl stem. Local clipped cells and physical cleaning remain subject to screening.

![Inlet, oblique and section views from fine print meshes](images/layered-v07.png)

![Pinecone flare and stacked honeycomb offset at zero, half and full range](images/layered-variations-v07.png)

## Permanent Ghost view

**Ghost** appears in the desktop view toolbar and mobile Model view selector, including when a valid model is ready. It uses the same transparent material as the previous-model preview. Current-model Ghost retains current measurements, checks and exports. The temporary previous-model ghost remains explicitly labeled and never supplies current data.

View selection changes materials without rebuilding the CAD mesh or refitting an initialized camera. Explicit camera reset remains available in Ghost mode.

## Core measurements

- **Air-contact area, mm²:** triangle area belonging to the core on the complete, uncut assembly boundary. Buried core/shell joints disappear in the fused union and are excluded. Cutaway caps are never counted.
- **Metal volume, mm³:** native solid volume inside the usable core envelope, including connecting structure and filled enclosed pockets. Fused overlap inside the shell is clipped away.
- **Solid density:** metal volume / core envelope volume. This is a percentage of space occupied by metal, distinct from material density and the implicit pattern threshold.
- **Porosity:** one minus solid density.

The envelope includes the main cylindrical core and any narrower protruding stem. Independent cores use their design diameter; fused cores use the shell's inner diameter. Exposed surfaces in modeled gaps can be counted even if real flow bypasses them. These are geometric measurements, not verified flow-wetted area or thermal effectiveness.

The desktop footer shows core area and density. Mobile Model details and the expandable **Core metrics & heat / draw study** panel show these with metal volume and porosity. Pending/invalid geometry does not borrow previous measurements.

## Heat/draw reference study

This panel is a framework for scenario comparisons and later calibration. It does not infer convection, tortuosity or loss coefficients from a pattern and does not establish which family performs best.

Study inputs are saved in the project recipe and support Undo. Changing them updates estimates without regenerating the CAD geometry. Prepared exports and screening reports are invalidated when recipe inputs change, so exported assumptions stay tied to the current project.

Defaults are 8 inlet L/min, 22°C inlet air, an assumed uniform 300°C core, an assumed convection coefficient `h = 40 W/m²K`, and an effective-length multiplier of 1. These are editable scenario choices, not a calibration result, coil settings or recommended operating conditions.

### Geometric inputs

The generator takes 24 equally spaced axial sections. Each air section is the core envelope minus the core metal. It records open area `A`, total wetted perimeter `P`, segment length and axial position. The panel plots relative open area along the core and reports the narrowest sampled area.

The samples do not prove a connected finite-width route, capture every constriction, resolve flow distribution or include the plenum, outlet, bowl, screens and bypass space beyond the core envelope.

### Friction baseline

For each section, `Dh = 4A/P`, `u = Q/A`, and the smooth circular-channel laminar reference is integrated as:

```
Δp = Σ 32 μ u (segmentLength × lengthFactor) / Dh²
Re = ρ u Dh / μ
```

All calculations convert millimeters to SI units. Inlet L/min is converted to m³/s. Dry-air density uses `ρ = 101325 / (287.05 × T)` with T in kelvin. Viscosity uses Sutherland's law with `μ0 = 1.716e−5 Pa·s`, `T0 = 273 K`, `S = 111 K`. Air properties are held at the inlet temperature.

The numeric friction baseline is withheld for a closed sampled section or equivalent Reynolds above 2300. The circular-channel regime threshold is not a transition criterion for these complex cores. Turning, entrance/exit losses, roughness, separation, local acceleration and heating-induced property changes are unmodeled. The number is not a prediction of actual whole-head draw resistance.

### Isothermal heating scenario

Assuming all measured core area experiences the user-entered `h`, integrating `dT/dA = h(Tcore − T)/(massFlow × cp)` gives:

```
massFlow = inletDensity × inletVolumeFlow
NTU = h × coreArea / (massFlow × cp)
effectiveness = 1 − exp(−NTU)
Tout = Tin + effectiveness × (Tcore − Tin)
airHeatingPower = massFlow × cp × (Tout − Tin)
```

`cp = 1005 J/kg·K` is held constant. Core temperature is assumed uniform and fixed. Conduction from the coil and shell, warm-up, recovery, deposits, herb loading and nonuniform useful surface contact are unmodeled. A closed sampled section suppresses heating outputs as well. These reference models need physical pressure/temperature measurements and later validated flow/thermal analysis.

### Export and verification

STL ZIPs include `core-study.json`; 3MF includes `Metadata/core-study.json`. The file records units, geometric inputs, all section samples, scenario parameters, numerical outputs, method and assumptions. It is separate from the manufacturing report.

Analytic tests compare an annular core with its known volume and area, verify that a fused block excludes buried core faces, and compare the friction baseline with circular-tube Poiseuille flow. Tests cover model trends and unavailable outputs for blocked/out-of-regime cases. All four starters exercise both new families in fused/separate modes, with independent STL parsing and detailed 3MF exports including bowl stems.

Fine CAD inlet, oblique, twisted and section meshes were visually reviewed. Browser checks verify Ghost selection, current geometry measurements and study updates without a rebuild. This QA browser disables WebGL and its screenshot capture timed out, so no new live GPU/phone visual acceptance is claimed.

### Technical references

- [OpenStax: Viscosity and Turbulence](https://openstax.org/books/university-physics-volume-1/pages/14-7-viscosity-and-turbulence), Poiseuille resistance and its laminar circular-tube scope.
- [COMSOL: Sutherland's Law](https://doc.comsol.com/6.4/doc/com.comsol.help.cfd/cfd_ug_fluidflow_high_mach.08.46.html), SI reference viscosity parameters for air.
- [NASA Glenn: Equation of State](https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/equation-of-state/), ideal-gas density and absolute temperature.
- Lienhard and Lienhard, [A Heat Transfer Textbook](https://ahtt.mit.edu/wp-content/uploads/2024/04/AHTTv600.pdf), constant-wall-temperature effectiveness/NTU relationship. The publisher search excerpt was available; full PDF retrieval failed during this revision. The scenario equation above also follows directly from the stated energy balance.
