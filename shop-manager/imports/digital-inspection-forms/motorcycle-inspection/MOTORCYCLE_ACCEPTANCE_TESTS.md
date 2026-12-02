# Motorcycle Inspection Acceptance Tests

## Core workflow
1. Create a 150cc chain-drive motorcycle report from Garage/Rides; identity pre-fills correctly.
2. Create a scooter report; CVT fields display and chain fields are hidden or N/A.
3. Create a shaft-drive report; final-drive oil/leakage fields display.
4. Create an electric motorcycle report; engine-cc requirement is replaced by motor-power and traction-battery fields.
5. Create a pre-detail report; mechanical repair authorization is not implied.
6. Create an owner update; verification badge remains Owner Reported.

## Validation
1. Combustion vehicle below 49cc is rejected by this template.
2. Missing VIN/chassis, odometer or inspector blocks finalization.
3. Less than 80% of applicable checkpoints blocks finalization.
4. Immediate/unsafe finding without note blocks finalization.
5. Immediate/unsafe finding without linked photo blocks production finalization.
6. N/A checkpoints do not reduce condition score.

## Evidence and map
1. Markers retain percentage position after resizing mobile to desktop.
2. Marker stores view, area, damage type, severity, note and linked media.
3. Required overview, odometer, VIN/chassis and engine-number photos are enforced.
4. Evidence uses private URLs; unauthenticated direct-object access fails.
5. EXIF GPS is absent unless explicit consent is stored.

## Work-order automation
1. Completing a motorcycle work order creates one post-repair report and one vehicle event.
2. Retrying the same completion version creates no duplicate.
3. Installed part brand/number/quantity/warranty/odometer are preserved.
4. Reopening and re-completing creates an addendum or new completion version without editing the original.

## Immutability and security
1. Finalized report update is rejected.
2. Correction creates a linked addendum and retains original hash/payload.
3. Vehicle owner can read full private history.
4. Shop can access only authorized vehicles/reports.
5. Public report excludes signatures, contact data, invoices and private media.
6. Owner-reported data cannot be relabeled 365 Verified without an authorized verification action.

## Rendering
1. Form is usable at 360px width without inaccessible controls.
2. Tablet layout supports glove-friendly touch targets.
3. A4 and Letter print output does not clip tables, signatures or QR code.
4. Public report shows immediate findings first and has a clear Do Not Ride warning where applicable.

## Conditional-logic tests

1. Select **Chain** and confirm chain slack, lubrication and both sprocket checks appear; CVT, external-belt and shaft sections do not.
2. Select **External drive belt** and confirm belt wear/cracking and belt tension/deflection appear.
3. Select **CVT belt** and confirm CVT belt wear/width, service interval, rollers/sliders and centrifugal clutch operation appear.
4. Select **Shaft drive** and confirm final-drive oil, leakage/seals, play and noise fields appear.
5. Select **Liquid-cooled** and confirm coolant, radiator, hoses, water pump and fan fields appear; air-fin checks are hidden from the base engine section.
6. Select **Air-cooled** and confirm cooling-fin and airflow checks appear; coolant/radiator checks are hidden.
7. Select **Battery Electric** and confirm engine displacement and combustion-only fields disappear, while traction battery, charging port, charger, motor/controller, isolation warning and regenerative-braking checks appear.
8. Change among drive/cooling selections and confirm previously entered data is preserved but only currently relevant checkpoints count toward completion.
9. Attempt finalization and confirm the 80% threshold is calculated from currently visible checkpoints.
