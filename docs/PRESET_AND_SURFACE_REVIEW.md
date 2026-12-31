# Preset density, mobile controls and inlet surfaces — 0.9

The twelve starting points now target about 50% metal by volume in the usable core envelope. This is a design target, not a measured equivalence to a packed-ball head. A ball bed's packing, sphere size and available surface differ from a continuous printed core; matching density does not establish heating or draw performance.

## Measured starting points

These are actual detailed fused meshes, with automatic enclosed-pocket filling enabled and the outlet extension disabled. Area is geometric exposure attributed to the core on the assembled boundary, with buried joints and the shared shell rim excluded. It is not a measurement of how much surface the flowing air actually reaches.

| Starting point | Pattern | Solid fraction | Exposed core area |
| --- | --- | ---: | ---: |
| 20 / Injector | Gyroid | 49.7% | 43.66 cm² |
| 20 / Diffuser · wired | Gyroid | 49.6% | 35.05 cm² |
| 25 / Injector | Gyroid | 49.7% | 73.10 cm² |
| 25 / Diffuser | Gyroid | 49.7% | 73.10 cm² |
| 20 / Pinecone · flared rows | Pinecone louvers | 50.1% | 46.54 cm² |
| 25 / Pinecone · diffuser | Pinecone louvers | 49.1% | 52.98 cm² |
| 20 / Stacked honeycomb | Stacked honeycomb | 49.7% | 35.11 cm² |
| 25 / Stacked honeycomb · twisted | Stacked honeycomb | 51.2% | 51.70 cm² |
| 20 / Crossflow honeycomb · wired | Crossflow honeycomb | 50.2% | 26.47 cm² |
| 25 / Schwarz diamond | Schwarz diamond | 46.5% | 105.48 cm² |
| 20 / Coral fins · twisted | Dendritic coral fins | 49.2% | 48.80 cm² |
| 25 / Gill fins · twisted | Leaf / gill fins | 49.1% | 46.70 cm² |

[Machine-readable measurements](preset-measurements-v09.json) retain the full precision, units, quality and construction mode. Preview sampling can give slightly different numbers. Switching to an independent core adds sleeves/clearances where needed and changes its envelope and density. The sheet threshold slider is not a percentage.

Pinecone scales have broader circumferential coverage and a thicker annular spine. Flare, layer pitch and twist remain adjustable. Stacked starts use narrower cells and thicker walls, retaining the alternating center-to-junction displacement. These are geometry revisions, not thermal optimization.

![Actual detailed independent pinecone and stacked-honeycomb print meshes](images/dense-cores-v09.png)

These CPU ray traces show real fine print meshes. The independent honeycomb's peripheral connecting sleeve hides its layers from the side; its interior still follows the layered displacement. Images do not prove minimum wall, support removal or powder accessibility.

## Rim artifacts and geometry checks

The green sawtooth fringe at the fused inlet was a surface-attribution problem on shared coplanar metal: the CAD union could retain the core's source ID on small patches of the shell rim. The single physical union boundary is retained. The viewer colors the shared inlet strip outside the actual faceted bore as shell, using live radius/height/segment uniforms. Core-only inspection retains the core's color. Solid-section cut faces retain their separate cap material.

![Same detailed union, original source-face colors and corrected shared-rim colors](images/rim-attribution-v09.png)

The right image applies the CPU equivalent of the viewer's color mask to the same physical mesh as the left. This verifies the geometric mask and its visual intent, not live GPU shader execution. Core surface area is independently clipped to the shell bore for measurement so shared inlet metal over the shell does not inflate it. The print union keeps its positive joint overlap.

The higher default sheet threshold also exposed a real Float32 closure failure in a separate wired 20 mm diffuser with a diamond core. Consolidating CAD source IDs can create new tiny edges. Independent cores now receive a second native kernel simplification after consolidation, with maximum surface movement of 0.0001 mm. Strict indexed-edge/orientation, positive-volume and one-component checks remain active, including independently parsed STL output. No nonzero-area triangles or detached metal are discarded to obtain a pass.

## Mobile workflow

Internal profile is one collapsible group containing all nine original descriptive pattern cards. The extra mobile selector is removed. Starting point opens a card browser with Envelope and Core studies categories; size, interface and heating mode have separate labels. Selecting a card closes the chooser. Escape closes it without closing the sheet.

Core air area and density occupy the lower left and right corners above the sheet. Only the widgets have backgrounds; the center remains clear. Camera projection uses the actual uncovered viewport without reserving the former full-width measurement strip. Orbit, pan and zoom persistence remain unchanged.

![Responsive preset cards and separated corner metrics](images/presets-v09.jpg)

This is the real responsive app in a 393 × 800 browser frame. WebGL is disabled in the QA browser, so the capture shows its explicit fallback instead of a model. Browser checks confirm the nine descriptive cards, direct selection, preset categories/cards and measured corner placement. Live GPU shading/framing and physical-phone touch behavior still need device acceptance.

## Reproduce and update

```sh
npm test
npm run build
npm run review:presets
```

The review command checks every detailed starting mesh for connected geometry and a 45–55% solid fraction, writes measurements, and renders four independent layered cores into `.local-renders/presets/`. The 263-test suite and production build pass. Shader-source tests use the installed Three.js standard shader, but cannot establish that a phone's GPU compiles and renders it correctly.

Application version is 0.9.0; recipe schema remains v8. Saved/custom projects keep their settings. Select a starting preset again to load the revised density settings. Physical fit, retention, manufacturing access and heat/draw performance remain separate development work.
