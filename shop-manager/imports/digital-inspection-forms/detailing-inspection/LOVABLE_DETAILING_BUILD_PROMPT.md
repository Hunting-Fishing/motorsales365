# Lovable Build Specification — 365 Pre-Detail / Car Wash Digital Check-In

Implement this as a production module inside the existing **365 Motor Sales** application. Do not build an isolated toy form and do not duplicate the existing vehicle, profile, work-order or inspection architecture.

## Objective

Create a world-class digital check-in for car-wash and detailing companies that:

- records pre-existing vehicle condition before service;
- protects customers and shops with transparent evidence;
- activates correct checklists for finish, roof, powertrain, vehicle category and selected services;
- converts findings into a quote and authorization record;
- links the finalized report to the vehicle VIN/chassis history;
- supports shop, mobile detailer, dealership and fleet workflows;
- generates a polished customer-facing report;
- keeps sensitive evidence private.

## Routes

- `/shop-manager/detailing/check-in/new`
- `/shop-manager/detailing/check-in/:reportId`
- `/shop-manager/detailing/reports/:reportId`
- `/shop-manager/detailing/queue`
- `/garage/:vehicleId/history/:eventId`
- customer portal read-only report route using existing authentication

## Shared engine requirements

Use the existing inspection engine and tables for:

- `inspection_reports`
- `inspection_items`
- `inspection_media`
- `inspection_damage_markers`
- `vehicle_events`

Use `PRE_DETAIL` as the report type. Load the supplied versioned JSON definition from `detailing-template-config.json`. Add only detailing-specific extension tables from `supabase-detailing-extension.sql`.

## Required screen structure

1. Visit/customer/vehicle identity
2. Service selection and quote
3. Finish, roof, powertrain and materials
4. Visual damage map
5. Dynamic checklist modules
6. Photo evidence
7. Recommendations and limitations
8. Authorization and signatures
9. Finalized customer report

## Conditional logic

Implement every rule in `CONDITIONAL_LOGIC_MATRIX.md`.

Visible modules must react immediately to:

- selected service lines;
- exterior finish;
- wrap/PPF and coating presence;
- roof type;
- EV/hybrid powertrain;
- pickup category;
- automatic/tunnel method conflicts.

Hidden modules must not count toward completion. Preserve draft values when temporarily hidden, but exclude hidden items from final payload unless the user deliberately re-enables the condition.

## Status system

- CLEAR
- EXISTING
- LIMIT
- STOP
- N/A

A STOP item requires:

- written note;
- evidence photo or marker reference;
- manager review;
- customer acknowledgement where scope changes.

## Photo workflow

Default mandatory views:

1. Front
2. Rear
3. Left
4. Right
5. Roof/upper surfaces
6. Dashboard/odometer
7. Front interior
8. Cargo/trunk/bed

Increase requirements for interior, engine-bay, underbody, paint correction, ceramic and biohazard services according to the config.

Use native camera capture on mobile. Upload directly to a private Supabase Storage bucket:

`inspection-evidence/{vehicle_id}/{report_id}/{uuid}.{ext}`

Store MIME type, byte size, capture time, uploader, item/marker reference and SHA-256 hash. Use expiring signed URLs.

## Damage map

Provide top, left and right views with tap-to-place markers. Marker data:

- view code;
- x/y percentage;
- category;
- severity;
- note;
- linked evidence media.

Support move, edit and delete before finalization.

## Quote and authorization

Service prices shown in the client are estimates. The server must recalculate totals from authorized service lines before accepting finalization.

Capture:

- currency;
- requested and recommended service lines;
- authorization increase limit;
- service limitations;
- expected results;
- specialty finish instructions;
- customer acknowledgements;
- manager approval;
- customer and inspector signatures.

Do not describe the agreement as a blanket waiver. Terms must acknowledge pre-existing condition and limitations while preserving liability for proven negligence or misconduct.

## Finalization

Use a server-side transaction:

1. Validate required identity and VIN/plate.
2. Validate visible required checkpoints.
3. Validate photo count.
4. Validate STOP evidence and manager approval.
5. Validate authorization acknowledgements and signatures.
6. Recalculate quote total.
7. Build canonical JSON payload.
8. Hash the canonical payload.
9. Lock the report.
10. Create a vehicle-history event.
11. Link the work order/appointment.
12. Produce a customer-readable report.

Finalized reports are immutable. Corrections are new addenda with `supersedes_report_id`.

## Work-order automation

When a detailing work order reaches Completed or Paid:

- attach the finalized check-in;
- generate a service-completed event;
- record service lines and products where available;
- create before/after photo grouping;
- expose only safe summary data to the owner’s Garage/Rides history;
- never expose customer contact details, signatures or private raw evidence publicly.

## Roles and RLS

- customer/vehicle owner: read own finalized reports;
- assigned inspector/detailer: create/edit assigned drafts;
- shop manager: review STOP conditions and finalize;
- admin: audit and template management;
- public: no direct access to private reports or media.

## UI quality

Mobile-first, thumb-friendly and camera-centric. Keep the desktop three-column layout: navigation, form and live summary. Use the existing 365 design tokens. The print report should be professional, compact and branded but must not rely on browser-only controls.

## Deliverables

- production routes/components;
- versioned template loader;
- database migrations and RLS;
- storage workflow;
- server-side finalization;
- printable report;
- queue/dashboard;
- work-order and vehicle-history integration;
- automated tests matching `DETAILING_ACCEPTANCE_TESTS.md`.

Do not mark this feature complete until all conditional branches and finalization tests pass.
