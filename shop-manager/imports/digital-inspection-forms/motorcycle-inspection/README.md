# 365 Motor Sales — Motorcycle Digital Inspection System (49cc+)

This package digitizes the motorcycle inspection design into an interactive, VIN/chassis-linked inspection workflow for motorcycles, scooters, underbones, trikes and electric two/three-wheel vehicles.

## Files
- `motorcycle-inspection-form.html` — standalone mobile/desktop interactive prototype.
- `motorcycle-template-config.json` — motorcycle fields, report types, conditional logic and evidence rules.
- `supabase-motorcycle-extension.sql` — additive motorcycle schema for the generic 365 inspection engine.
- `LOVABLE_MOTORCYCLE_BUILD_PROMPT.md` — production implementation specification for the existing 365 Motor Sales project.
- `MOTORCYCLE_ACCEPTANCE_TESTS.md` — functional, safety, security and workflow acceptance tests.
- `motorcycle-pre-inspection-visual.png` — the approved visual report concept used as the design reference.

## Prototype functions
- Five motorcycle workflows: pre-listing, pre-service, pre-detail, post-repair and owner update.
- 49cc+ combustion validation and electric-motor-power alternative.
- VIN/chassis, engine number, motorcycle type, drivetrain, cooling and brake-system fields.
- Motorcycle-specific checkpoints and measurements.
- Clickable condition/damage map.
- Evidence photo previews.
- Inspector and customer signatures.
- Live score, completion and safety summary.
- Browser draft persistence, JSON export, print and prototype finalization.

## Production rules
1. Use the existing 365 logo and design system; do not replace the brand.
2. Store images and signatures in private Supabase Storage and issue signed URLs.
3. Strip image EXIF GPS unless the user explicitly consents.
4. Finalized reports are immutable. Corrections are append-only addenda.
5. Owner-reported records must not display a 365 Verified badge.
6. A completed motorcycle work order creates exactly one post-repair report and vehicle-history event.
7. Public listing history must exclude private contact data, signatures, internal notes and invoices.
8. Review foreign keys and enum names against the existing production schema before applying SQL.

Open `motorcycle-inspection-form.html` in Chrome or Edge to test the prototype.
