# RootVape 0.14.0 — starting points and fit workflow

The controls now begin with **Starting point**, followed by **Project details** (design output, name and measurements). Parameter sections follow the design sequence: Envelope, Bowl interfaces, Heat exchanger, Handle mount, then Print checks. Exact dimensions remain in their related disclosures. All six coil classes are visible together: 16, 20, 25, 30, 35 and 40 mm.

## Common-coil examples

The picker contains 16 complete heads: four layouts for each 16/20/25/30 mm nominal coil class. A coil-size filter keeps the examples manageable. Each layout states which interface is at the top and bottom.

| Coil class | Injector example | Diffuser example | Mixed-end examples |
|---|---|---|---|
| 16 mm | 14 mm injector | 14 mm straight socket | Diffuser below / injector above; reversed |
| 20 mm | 18 / 18.8 mm injector | 22 mm socket | Diffuser below / injector above; reversed |
| 25 mm | 18 / 18.8 mm injector | 22 mm socket | Diffuser below / injector above; reversed |
| 30 mm | 18 / 18.8 mm injector | 22 mm socket | Diffuser below / injector above; reversed |

These are nominal editable studies. A nominal coil class does not establish a measured bore, heated band length, bottom spiral opening or controller compatibility. Generic measurement and interface guidance replace manufacturer and retailer links, including links in historical research notes and candidate data.

## Air bores

New interfaces use the largest bore on the 0.1 mm control grid that retains the shell shoulder and the chosen process's injector-wall or socket-seat limit. Each interface offers **Use maximum air bore**. Resizing a coil tracks the maximum for a bore already at that maximum, preserves smaller custom bores, and clamps a bore that would exceed its resized geometry. Existing saved projects retain their bore values.

## Handle ring

Wireless collar mounts offer **Automatic**, **Top**, and **Bottom**. Automatic places the ring at the wider connection; equal widths use the top. A lower ring occupies the beginning of the body, outside the usable coil-contact span. The coil enters from the opposite end. The fit check includes the ring, both connections, existing stop shoulders, and axial-coil opening constraints. Selecting a different end preserves the head's upper envelope when the required heated span permits it; it never hides an insertion collision.

The radial pilot remains blind. Export metadata records the resolved ring end and actual insertion route. Ear, rim and sidewall mounts retain their existing behavior.

## Pinecone revision

| Setting | 0.13.0 study | 0.14.0 study |
|---|---:|---:|
| Pattern scale | 12 mm | 8.5 mm |
| Petal thickness | 3 mm | 2.1 mm |
| Slot width | 2.4 mm | 2 mm |
| Central spine | 8.5 mm | 4.5 mm |
| Layer pitch target | 5.5 mm | 4.3 mm |
| Row twist | 120° | 300° |
| Core metal density | 48.1% | 50.4% |

The finer construction uses more smaller petals and a narrow peripheral band that connects rows to the shell. A schema-15 construction flag preserves saved schema-14 broad petals exactly until explicit replacement. Genuine previous-version fixtures test both density and exposed area after migration.

![Actual Fine meshes: previous and revised pinecone, core/inlet/cutaway](images/pinecone-0140.png)

## Screening and verification

All **21 offered presets** pass the full Fine manufacturing gate: closed connected print parts, dimensional checks, sampled wall and powder clearance, 45–55% metal density, and less than 10% straight axial sight. The measured catalog ranges from 47.8% to 53.2% metal, with at most 3.1% sampled straight axial sight. The 16 head examples have no nominal coil-fit errors.

Reproduce the screen and before/after renders:

```sh
npm ci
npm test
npm run build
npm run review:presets -- .local-renders/presets-0140 --no-renders
node --import tsx scripts/render-workflow.ts
```

[Measured catalog summary](data/workflow-0140.json) includes the remaining manual reviews. Passing geometric screening does not establish heating, draw resistance, hot fit, strength or physical qualification.

The release also reduces the XYZ gizmo to 96 px desktop / 90 px mobile, softens its idle appearance, retains focus feedback and expanded touch targets, and adds dayhawk / [EntExchange.org](https://EntExchange.org) attribution in Credits. The production build and automated controls/CAD/export checks are verified. An interactive browser check could not run because the workspace browser could not reach the isolated local server; the native browser fallback also failed to accept input.
