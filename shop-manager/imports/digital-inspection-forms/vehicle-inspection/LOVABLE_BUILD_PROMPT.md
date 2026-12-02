# Lovable Build Prompt — 365 Motor Sales VIN-Linked Digital Inspection System

Build a production-grade, mobile-first Digital Vehicle Inspection module inside the existing **365 Motor Sales** application. Use the existing visual system and the user's real supplied 365 logo only; do not invent a replacement logo. Stack: React/TypeScript, Supabase Auth/Postgres/Storage/Edge Functions.

## Product objective
Create a permanent, auditable vehicle-history system where inspections, work orders, installed parts, maintenance, body/detail condition, diagnostic results, photos and owner updates are linked to the vehicle record and VIN/chassis number. A completed shop work order must automatically generate a vehicle-history event and a post-repair report, even when the technician did not manually create a separate inspection.

## Roles
- Vehicle owner
- Buyer / public viewer
- Technician
- Detailer
- Shop manager
- Independent shop
- 365 verified shop
- 365 administrator
- System automation service

## Report workflows
1. Pre-Listing / Pre-Purchase Inspection
2. Pre-Service / Courtesy Inspection
3. Pre-Detail Condition Report
4. Post-Repair Verification
5. Owner Maintenance / Ride Update
6. Correction / Addendum to a finalized report

## Core UX
- Start from a vehicle already in the user's Garage/Rides, a marketplace listing, a shop work order, or manual VIN entry.
- VIN/chassis lookup pre-fills year, make, model, trim, body style and engine where data is available.
- Large mobile touch targets; technician can complete the form one-handed.
- Save draft automatically and resume across devices.
- Navigation shows completion by section.
- Four condition states: Checked/Acceptable, Service Soon/Monitor, Immediate/Unsafe, N/A/Not Inspected.
- A red/immediate condition requires a technician note and at least one photo before finalization.
- Safety-critical red conditions produce a prominent “Do Not Drive / Tow Recommended” option and a safety flag.
- Tables support measurements, units, notes, recommendations, estimated due interval and evidence.
- Vehicle damage map supports front, rear, left, right, top and interior views. Clicking creates a marker with category, severity, note and linked photo.
- Required photo set: front 3/4, rear 3/4, both sides, dashboard, odometer, VIN/chassis, engine bay, underbody when available, and close-ups for findings.
- Tire module: tread depth, PSI, DOT/date code, brand/model/size, wear pattern and replacement recommendation for LF/RF/LR/RR.
- Brake module: pad/shoe measurement, rotor/drum measurement where available and condition by wheel.
- Battery module: resting voltage, charging voltage, rated CCA, measured CCA and result.
- Diagnostic module: scan source, DTC code, module, current/pending/history status, freeze-frame summary and readiness monitors.
- Signatures: inspector and customer acknowledgement. Acknowledgement is separate from repair authorization.
- Final review screen shows condition score, safety flag, missing evidence, pass/monitor/immediate counts and public/private visibility.

## Final report
Generate a responsive web report and printable PDF with:
- Real 365 branding
- Tamper-evident public report ID and QR code
- Vehicle identity and odometer
- Inspector/shop identity and verification level
- Condition summary and score
- Safety-critical findings first
- Section tables with status, measurement, note and evidence thumbnails
- Tire/brake/battery/diagnostic panels
- Damage map
- Recommendations and limitations
- Signatures and timestamps
- Revision/addendum history
- Disclaimer that the inspection reflects accessible conditions at the recorded time and does not guarantee future condition

## Marketplace integration
On a vehicle listing, show only owner-approved public history summaries. Never expose private invoices, customer contact information, signatures, internal shop notes or unredacted documents. Public cards show date, odometer, event type, verification badge, major work summary and report link.

## Work-order automation
When a work order changes to Completed/Paid:
- Read labor operations and installed parts.
- Create a POST_REPAIR inspection/report event linked to the vehicle and work order.
- Record part name, brand, part number, quantity, warranty, installed date and odometer.
- Record removed/replaced component when known.
- Include technician verification checkpoints and road-test outcome.
- Generate a vehicle_events row.
- Prevent duplicate events with an idempotency key based on work_order_id + completion version.
- If the work order is reopened, append a correction/addendum; never rewrite the historical event silently.

## Owner updates
Owners can manually add maintenance and installed parts from Garage/Rides. Label these as Owner Reported unless verified by a shop or receipt. Allow receipt/photo upload. Do not display owner-entered claims as 365 Verified.

## Trust and audit controls
- Finalized reports are immutable.
- Corrections create append-only addenda linked to the original.
- Store final report JSON and SHA-256 hash.
- Record created_by, device/session, timestamps and verification level.
- Use private Supabase Storage buckets and signed URLs.
- Strip EXIF GPS by default unless explicit consent is given.
- Apply RLS so vehicle owners and authorized shops see private reports; public users see only explicitly published summaries.
- Maintain a complete audit log for status changes, edits, finalization and publication.

## Analytics
Provide shop and owner dashboards for:
- Vehicles inspected
- Immediate findings
- Deferred recommendations
- Work converted from inspection
- Average condition score
- Upcoming maintenance based on mileage/date
- Repeat defects
- Evidence completeness

## Acceptance criteria
- Works at 360px mobile width and desktop.
- Draft persists after refresh and sign-in on another device.
- Cannot finalize without VIN/chassis, odometer, inspector identity and 80% of applicable checkpoints.
- Every Immediate finding requires note + photo.
- Finalization locks the original report.
- Completed work order creates exactly one linked post-repair history event.
- Vehicle owner can see full private history; public viewer sees only owner-approved public summaries.
- Printable report is legible on A4 and Letter paper.
