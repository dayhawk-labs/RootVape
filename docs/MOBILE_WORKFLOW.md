# Mobile editing and internal outlet extension — 0.9

Revision 0.8 reduces scrolling and accidental edits, keeps the two core metrics visible while editing, and retracts the optional core stem into the outlet. It also adds eight pattern-study starts alongside the four envelope templates.

Revision 0.9 restores the descriptive pattern list inside one disclosure, replaces the native starting-point menu with categorized preset cards, and separates the two metrics into corner widgets. See [density and surface review](PRESET_AND_SURFACE_REVIEW.md).

![Responsive mobile controls with live core metrics above the sheet](images/mobile-controls-v08.jpg)

This browser capture verifies layout and controls. Its WebGL renderer is unavailable; it is not a live model-rendering acceptance image.

## Touch editing

Touching a slider does not jump its value. The gesture must move at least 9 CSS pixels and establish horizontal intent before it edits. Vertical or diagonal swipes lock to scrolling; a gesture that starts as a scroll cannot become a parameter edit midway through. Deliberate horizontal drags use the starting value, the actual bounded track width and the control's step. Touch cancellation ends the gesture. Mouse and keyboard range controls remain native.

The range uses `touch-action: pan-y`, leaving vertical panning to the browser. Tests cover intent classification, axis locking, quantization and bounds. Native gesture arbitration still needs Android/iOS device acceptance; a mouse-driven browser check is not a touch-scroll pass.

Control groups collapse independently. Body dimensions, structure and mating geometry start expanded in their respective tabs; secondary controls start collapsed. The profile summary names the selected family. Expanding it once shows the same nine descriptive cards used on desktop, with no nested selector. Project details and the heat/draw study remain expandable. A group containing an invalid numeric draft stays open so the error cannot be hidden by collapsing it.

The outer mobile workspace uses non-scrolling clipping. This prevents focusing controls in the translated sheet from scrolling the whole app and pushing its header out of view. Only the inspector's content scrolls.

## Visible metrics and framing

Core air-contact area and solid density remain in the lower left and right corners above the sheet as it opens or drags. Only the individual widgets have a background, leaving the center open. They use current generated geometry; a pending or invalid recipe displays dashes rather than presenting old measurements as current. The full measurement definitions and study limitations remain in [the layered-core notes](LAYERED_CORES_AND_STUDIES.md).

Customize opens at the partial stop. Export can open the full panel; dragging still supports all three stops. Full height reserves space for the model controls and metrics.

The camera projection shifts toward the center of the uncovered viewport, using the actual sheet edge with no extra full-width stats strip reserved. It does not change the user's orbit, pan target, camera distance or zoom. Dragging follows the panel immediately; snap transitions ease, and reduced-motion preference removes that easing. Returning to desktop clears the projection offset. This recenters the working view without refitting the model on option changes. Reset camera remains explicit.

## Core inside the outlet

**Heat exchanger → Outlet core extension** enables a stem whose depth is measured downward from the body base. New stems stop 2 mm above the outlet tip. The displayed setback equals `outlet.length − core.extensionDepth`.

Depth can run from zero (disabled) to the outlet length (flush). It cannot extend below the tip. Depth and outlet-length sliders share this arithmetic constraint, including typed input and imported project validation. Diameter, radial bore clearance and connected-stem checks remain active. An internal stem still needs airflow, cleaning and retention evaluation; this feature does not model the herb bed or bowl interior.

![Actual fine CAD sections with 2 mm internal tip setbacks](images/outlet-extension-v08.png)

Recipes now use schema v8. Version 1–7 recipes with `core.bowlExtension > 0` migrate to an internal stem ending 2 mm above the tip. Their other dimensions remain intact. Autosave and explicit imports show a migration notice. A disabled legacy extension stays disabled. New recipes use `core.extensionDepth`; older app builds reject v8 rather than interpreting the depth as a protrusion.

## Starting studies

The Starting point browser groups four envelope starts separately from eight core studies: 20/25 mm pinecone, 20/25 mm stacked honeycomb, wired crossflow honeycomb, Schwarz diamond, twisted coral and twisted gill fins. Each card separates its title, diameter, interface and heating mode. Selecting a card closes the chooser and returns focus to its summary. Escape closes the chooser without collapsing the sheet. These are editable geometry studies with explicit settings, not measured commercial compatibility or performance presets. All start with the outlet extension disabled and are checked for connected print geometry and nominal coil-route clearance. Revision 0.9 targets 45–55% measured solid fraction across these starts.

## Verification scope

Automated checks cover all nine profiles with a flush internal stem, legacy retraction, coupled depth/outlet limits, new presets, touch-intent logic and actual Three.js projection math. Existing detailed export and geometry regressions remain active. Mobile browser checks use a 393 × 800 iframe to exercise the real responsive application, its sheet, groups, selectors, metrics and validation. WebGL is disabled in that browser, so live GPU recentering and physical-phone gestures are not claimed as verified.
