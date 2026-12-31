# RootVape 0.15.0 — density and exposed-area exploration

The optional **Design goals** panel sits at the start of Heat exchanger. It treats measured metal density and exposed geometric surface area together. All nine manual profiles and their detailed controls remain available; the main construction group is labeled **Advanced geometry**.

## Goals and comparison

- Enter a metal-density range, then maximize exposed area within that range or request an exposed-area target.
- Explore gyroid, Schwarz diamond, or both inside the current hardware. The bounded search varies cell scale and density threshold; it retains the existing sheet twist. Other profiles remain available manually and can serve as the comparison baseline.
- Density and area share the comparison plot and receive equal visual emphasis. Area per unit of core-envelope volume is included alongside total exposed area.
- Inspect actual Fine cutaway diagrams before applying a variant. A starting design that remains the best match found is identified explicitly. A requested target may be unreachable; closest valid alternatives are labeled accordingly.

The target score uses equal normalized deficits: distance outside the density range divided by its width (with a five-percentage-point floor), plus shortfall below the requested area divided by that area. Within satisfied goals, greater exposed area ranks first. In maximize-area mode, the density range determines eligibility for the leading group, then exposed area ranks the results. This is a bounded geometric search, not a global optimum or a thermal ranking.

## Fixed hardware and manual control

Generation does not alter the project name, evaluation scenario, coil, interfaces, body, handle, retention, assembly fit or manufacturing settings. Only core parameters change when a result is explicitly selected. Undo restores the previous core. Users can switch between checked variants from the same exploration; a subsequent manual geometry edit invalidates those results for application until a new search runs.

Targets never constrain ordinary manual editing or make a geometrically valid model unexportable. Goal settings are saved in schema-16 project files and exported metadata. Versions 1–15 receive default goals without geometry changes. Updating goals reuses current CAD and manufacturing evidence, while invalidating a prepared export that contains old project metadata.

## Sampled constraints and responsiveness

Each offered variant must be closed and connected, clear the existing Fine automatic checks, and meet the requested sampled wall and passage-clearance screens. Supplier limits remain applicable. A stricter passage goal is checked on a temporary screening recipe; it does not silently replace the project's manufacturing settings. Powder access is not an assembled through-flow proof, and normal wall chords are not certified minimum wall measurements.

Exploration runs in its own local worker, with progress and cancellation. It attempts up to ten variants and retains up to six checked alternatives; a 90-second budget is checked between variants. A synchronous mesh/scan already in progress can extend the limit. Completed work can be returned when the time limit is reached. Manual edits terminate the search, and queued stale callbacks are ignored. Completed or cancelled jobs never restart simply because a user undoes an edit.

## Measured examples

Four representative geometries were explored using actual Fine builds and sampled manufacturing checks. Identical copies of the starting design are omitted from the alternatives.

| Fixed geometry | Starting density | Starting exposed area | Best new exposed area | Result |
|---|---:|---:|---:|---|
| 16 mm injector | 48.9% | 14.57 cm² | 14.38 cm² | Starting design remains the best area match |
| 20 mm injector | 49.1% | 21.19 cm² | 21.46 cm² | Higher-area alternative at 45.6% metal |
| 25 mm diffuser / injector | 47.8% | 23.56 cm² | 30.46 cm² | Higher-area alternative at about 50.0% metal |
| 22 mm retrofit gyroid insert | 50.2% | 41.12 cm² | 40.57 cm² | Starting design remains the best area match |

These comparisons describe geometry, not measured heating, draw resistance or finished-part qualification. Some families produce no acceptable variant within a particular fixed envelope; rejected candidates and the reasons remain visible.

![Actual Fine cutaways and density/area comparison](images/goals-0150.svg)

[Measured exploration summary](data/goals-0150.json).

Reproduce the search and vector review:

```sh
npm ci
npm test
npm run build
npm run review:goals -- .local-renders/goals-matrix-0150 --matrix
npm run render:goals -- .local-renders/goals-matrix-0150
```

## Verification

Geometry tests exercise actual search, constraint rejection, fixed-hardware application, stale-result rejection and 3MF goal metadata. DOM interaction tests exercise same-click goal commits and worker creation, cancellation, manual edits, switching candidates and prepared-export invalidation. Existing preset gates remain in the regression suite.

An interactive browser review was blocked by the available browser's URL policy during preview setup. DOM tests and vector inspection provide verification of the new controls and comparisons, but do not replace a mobile/WebGL acceptance pass.
