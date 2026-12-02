# Lovable Build Prompt — 365 Motor Sales Motorcycle Digital Inspection System (49cc+)

Implement a production-grade, mobile-first motorcycle inspection module inside the existing **365 Motor Sales** application. This is an extension of the shared VIN/chassis-linked inspection engine, not a disconnected form or a static PDF.

Use the real supplied 365 Motor Sales logo and the application's existing design tokens. Do not invent a substitute logo. Target React/TypeScript with the project's existing routing, Supabase Auth/Postgres/Storage and established shop-manager/work-order integrations.

## Scope
Support motorcycles and scooters from 49cc upward, including:
- Scooters
- Underbones / step-throughs
- Standard / naked motorcycles
- Sport / supersport
- Cruisers
- Touring
- Adventure / dual-sport
- Off-road motorcycles
- Trikes / three-wheel motorcycles
- Electric motorcycles and scooters using motor-power fields instead of displacement

## Routes and entry points
Create or integrate equivalent routes using the existing router conventions:
- `/garage/:vehicleId/inspections/new?asset=motorcycle`
- `/shop-manager/work-orders/:workOrderId/inspection`
- `/listings/:listingId/inspection`
- `/reports/motorcycle/:publicId`
- Owner Garage/Rides history timeline
- Shop inspection dashboard

A report can start from an existing Garage/Rides motorcycle, marketplace listing, shop work order, or manual VIN/chassis entry.

## Motorcycle identity
Capture and persist:
- VIN or regional chassis number
- Engine number
- Plate number
- Year, make, model, variant
- Motorcycle type
- Engine displacement in cc; enforce 49cc+ for combustion vehicles
- Electric motor rated power in kW when displacement is not applicable
- Powertrain
- Transmission
- Final drive: chain, CVT belt, external belt, shaft, direct electric or other
- Cooling type
- Brake system: conventional, CBS/linked, ABS, cornering ABS
- Odometer and unit
- Color

VIN/chassis is the vehicle-history key. Engine number is a separate identity attribute and can change only through an audited correction/replacement event.

## Workflows
1. Motorcycle Pre-Listing / Pre-Purchase
2. Motorcycle Pre-Service / Work Order
3. Motorcycle Pre-Detail Condition
4. Motorcycle Post-Repair Verification
5. Owner Maintenance / Ride Update
6. Correction / Addendum

## Condition model
- Good / Operating Normally
- Monitor / Service Soon
- Immediate Attention / Unsafe
- N/A / Not Inspected

Every checkpoint supports status, measurement, unit, exact location, technician note, recommendation, due date/mileage, safety-critical flag and linked photos/videos.

## Motorcycle-specific sections
Build the full checklist from `motorcycle-template-config.json`, including:
- Identity/documents/security
- Exterior/bodywork/cosmetics
- Controls/cockpit
- Lights/electrical
- Tires/wheels/brakes
- Suspension/frame/steering
- Engine/fuel/cooling/exhaust
- Drivetrain/transmission
- Safety/road test
- Detail-condition workflow
- Post-repair verification
- Owner maintenance events

## Conditional logic
Do not show irrelevant fields as ordinary required fields:
- Chain drive: chain slack, alignment, lubrication and sprockets.
- CVT scooter: CVT case, belt interval, rollers and centrifugal clutch.
- External belt: belt wear, alignment and tension.
- Shaft drive: final-drive oil, leakage and noise.
- Liquid cooled: coolant, radiator, hoses and fan.
- Air cooled: fins, obstructions and heat damage.
- ABS/CBS: warning lamps, wheel-speed sensors and system results.
- Electric: traction-battery condition/SOH, charging port, charger, HV/LV wiring, motor/controller, isolation warnings and regenerative braking.

## Measurements
Create structured data panels for:
- Front/rear tire tread, pressure, size, brand/model and date code.
- Front/rear pad or shoe measurement and disc/drum measurement.
- Chain slack, adjuster position and sprocket condition.
- Belt deflection / CVT observations or shaft-drive oil result.
- Resting, cranking and charging voltage.
- Electric traction battery state of health where supported.
- Engine oil/coolant condition, idle RPM, operating temperature and compression/leakdown when performed.
- Diagnostic scan codes and road-test distance/result.

## Damage map
Use responsive motorcycle top, left, right and underside views. Tapping a location creates a marker with:
- View and X/Y coordinates
- Motorcycle area
- Damage type
- Severity
- Note
- Evidence media

Markers must remain aligned at all responsive sizes by storing percentage coordinates.

## Evidence
Required baseline photos:
- Front/overall
- Rear/overall
- Left side
- Right side
- Cockpit/instruments
- Odometer
- VIN/chassis stamping
- Engine number
- Tire/brake close-ups where measured
- Every immediate/unsafe finding

Use private Supabase Storage. Generate compressed thumbnails, retain an original-resolution evidence object when policy permits, strip EXIF GPS by default and use signed URLs.

## Finalization and trust
- Require VIN/chassis, odometer, inspector and 80% of applicable checkpoints.
- Combustion motorcycles require engine_cc >= 49.
- Electric motorcycles require motor power.
- Every immediate/unsafe finding requires a technician note and at least one linked photo.
- Safety-critical immediate findings offer “Do Not Ride / Tow or Transport Recommended”.
- Finalized reports are immutable.
- Corrections create append-only addenda linked to the original.
- Store final JSON and SHA-256 hash.
- Record actor, verification level, timestamps, device/session and source record.
- Owner-reported records remain clearly labeled and never become 365 Verified without verification.

## Work-order automation
When a motorcycle work order reaches Completed or Paid:
- Read labor operations and installed parts.
- Create exactly one `MOTO_POST_REPAIR` report and vehicle event.
- Link vehicle, shop, technician and work order.
- Record part name, brand, number, quantity, warranty, installed date, odometer and component location.
- Require final safety/road-test checks where applicable.
- Use an idempotency key based on work_order_id + completion_version.
- Reopened work orders create addenda; never rewrite finalized history.

## Public report and marketplace integration
Generate a responsive report and A4/Letter print layout showing:
- 365 branding
- Public report ID and QR code
- Motorcycle identity and odometer
- Shop/inspector and verification badge
- Condition score and safety conclusion
- Immediate findings first
- Checklist findings and evidence thumbnails
- Tire/brake/drivetrain/battery panels
- Damage map
- Recommendations, limitations and signatures
- Revision history

Listing pages show only owner-approved public summaries. Hide customer contact details, signatures, invoices, private documents and internal notes.

## Acceptance criteria
- Works at 360px width, tablet and desktop.
- Autosave works across authenticated devices.
- Template fields change correctly for chain/CVT/belt/shaft/electric motorcycles.
- Immediate findings cannot finalize without note + photo.
- Finalized report cannot be edited.
- Completed work order creates exactly one post-repair event.
- Owner sees private full history; public sees approved summaries only.
- A4 and Letter print reports are legible and do not clip tables.
- Existing car inspection and shop-manager workflows continue functioning.
