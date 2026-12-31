# Fin core patterns — revision 0.5 (retained in 0.6)

The supplied reference shows branching, fin-like metal, rather than a cage of tubes or small passages drilled through a solid block. Revision 0.5 rebuilds the coral and vascular families as branching fin sections with open axial air gaps. These are independent geometric constructions inspired by the reference; no topology-optimization or thermal-performance result is claimed.

![Actual generated core meshes: inlet, oblique and twisted views](images/patterns-v05.png)

The images above are CPU ray-traced from actual fine print meshes. Columns show dendritic coral, vascular fins and lamellae. Rows show inlet views, straight oblique views and 120° twisted oblique views. They are geometry inspection images, not browser screenshots or image-generated concepts.

| Family | Current construction | Main controls |
| --- | --- | --- |
| Dendritic coral fins | Curved radial stems, tapered side branches and smaller twigs; an open central hub | Primary branch thickness, scale, variation, seed, axial twist |
| Vascular fins | Forking metal veins around an open hub; air occupies the spaces between veins | Vein thickness, scale, variation, seed, axial twist |
| Leaf / gill fins | Curved radial fins around an open hub | Fin thickness, spacing scale, variation, seed, axial twist |
| Gyroid | Repeating implicit sheet clipped to the envelope | Cell size, density threshold |
| Straight channels | Hexagonally arranged axial bores | Spacing scale, density-derived bore size |

## Fin construction and twist

The three fin families are built as native 2D metal outlines, unioned and extruded along the core axis. The central opening is subtracted from the complete outline. There is no lid over the air gaps, no cage ring at each axial layer, and no mostly-solid vascular block.

**Fin twist** sets the actual total rotation between the bottom and top, from −180° to +180°. The native extrusion uses at most 6°/3° rotation and 2/1 mm axial spacing per segment in Fast/Fine detail. Zero leaves the section untwisted. The resulting solid is clipped to the actual core envelope and optional narrower stem.

The feature control is a construction dimension. Coral tips taper to 0.4 times the primary branch thickness; vascular tips reach 0.85 times nominal vein thickness. Print checks compares those nominal tip dimensions with the selected supplier reference. Clipped junctions and surfaces can still be thinner, and physical process acceptance is unqualified.

Fins share an open central hub and connect to the shell at their outer tips in fused mode. Independent fin cores do not receive the old gyroid sleeve; their hub joins the structure. The gyroid's independent sleeve remains available. Neither mechanism retains a removable insert in a housing.

## Recipe changes

Revision 0.5 introduced recipe v5 and fin twist; current files use v6. See [the new cellular families and ghost preview](CELLULAR_CORES.md). Older files open with zero twist. Body, bowl and handle dimensions are preserved, while coral/vascular/lamellar selections regenerate using the revised 0.5 construction. Older application versions reject v5 files instead of ignoring the twist parameter.

## Enclosed pockets and open routes

Automatic enclosed-pocket filling still operates on each final selected print body. Negative-volume enclosed cavity boundaries are filled with metal; positive disconnected metal is retained and can still block export. Open bores, exterior blind holes and narrow open chambers are preserved. Repair counts and actual added print volume are recorded.

The coarse powder grid remains separate. It can miss thin connections or flag cells behind restrictive routes. Such sampled cells are not treated as exact cavity solids. Print checks can suggest increasing the plenum or fin spacing, with explicit dimensions, regeneration and Undo. The former vascular-passage adjustment is removed because thickening the revised metal veins would narrow their air gaps.

## Visual and software verification

`npm run render:patterns -- <output-directory> coral vascular lamella` produces inlet, oblique, twist and section PNGs under `.local-renders/` from the same fine geometry used for export. It uses a small CPU triangle BVH, so it does not require WebGL. The rendered inlet and oblique meshes were inspected during this revision, including twisted geometry.

Automated checks cover all four starters in fused/separate construction, independently parsed STL, fine 3MF and bowl stems, positive/negative twist, central openings, a default metal-volume fraction below 66%, seeded layout changes, field help coverage and camera persistence through pending/changed builds.

The 0.5 release passed 171 automated tests and its production build. Live browser checks exercised the twist input, help opening, Escape dismissal and slider descriptions. Units stay with their values, ahead of the help button; explanations are short and popovers are compact.

![Compact slider help with value and unit kept together](images/slider-help-v05.jpg)

This environment's browser reports WebGL disabled; live GPU rendering and physical-phone orbit/touch acceptance remain pending. The software camera regression uses actual Three.js camera state and verifies preservation of orbit/pan/zoom until an explicit reset.

Heat transfer, finite usable flow widths, physical cleaning, supports, retention and final manufacturing remain unqualified.
