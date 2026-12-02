# 365 Pre-Detail / Car Wash Digital Check-In

This package contains a production-oriented digital check-in and pre-existing condition workflow for car-wash and detailing businesses.

## Core outcomes

- VIN/chassis-linked report
- Customer, shop, appointment and work-order association
- Dynamic service scope and preliminary quote
- Pre-existing damage map
- Conditional specialty-finish and vehicle-risk logic
- Interior, exterior, glass, wheel, operational and contamination checks
- Private photo evidence
- Customer custody and authorization record
- Customer and inspector signatures
- Draft, JSON export, print and finalization validation
- Immutable finalized-report architecture
- Vehicle-history event support

## Open the prototype

Open `pre-detail-car-wash-form.html` in a modern browser. No server is required.

## Production integration order

1. Install or reconcile `supabase-inspections-core.sql` with the existing 365 inspection engine.
2. Run `supabase-detailing-extension.sql` after adapting foreign-key table names.
3. Implement `LOVABLE_DETAILING_BUILD_PROMPT.md` in the 365 Motor Sales project.
4. Load `detailing-template-config.json` as a versioned inspection template.
5. Execute the scenarios in `DETAILING_ACCEPTANCE_TESTS.md`.
6. Review customer terms and data-retention language with local counsel before production use.

## Important

The prototype stores drafts in browser local storage and only previews photographs locally. Production must upload evidence to a private storage bucket using signed URLs and must not place customer vehicle evidence in a public bucket.
