# 365 Detailing Digital Check-In — Acceptance Tests

## A. Core check-in

1. Create a standard gloss sedan with a plate number, odometer and Premium Hand Wash.
2. Confirm the six always-on modules appear.
3. Answer every visible required checkpoint.
4. Confirm progress uses only visible checkpoints.
5. Confirm JSON export contains vehicle identity, selected service, items, quote and audit timestamp.

## B. Service-driven modules

6. Select Interior Refresh; confirm Interior Pre-Detail Condition appears.
7. Select Engine Bay Detail; confirm engine temperature, leaks, intake, electrical components and method controls appear.
8. Select Underbody Cleaning; confirm clearance, loose panels, leaks, rust, undercoating, sensors and heat controls appear.
9. Select Paint Correction; confirm paint thickness and test-spot controls appear.
10. Select Ceramic Service; confirm coating preparation, environment, batch, cure and aftercare controls appear.
11. Select Biohazard; confirm isolation, sharps, PPE, waste and manager controls appear.
12. Deselect a service; confirm its module disappears and no longer counts against completion.

## C. Vehicle and finish logic

13. Change finish to Vinyl Wrapped; confirm the wrap/PPF module appears.
14. Change finish to Matte and wash method to Automatic; confirm a conflict warning appears and manager review is required.
15. Change finish to Fresh Paint; confirm cure-age and painter-instruction checks appear.
16. Change roof to Fabric Soft Top; confirm seam, seal, drain and leak-history checks appear.
17. Change powertrain to EV; confirm charge-port, charging-state, HV, battery-intake and move-procedure checks appear.
18. Change category to Pickup; confirm bed, liner, tonneau, drain and tailgate checks appear.

## D. Evidence and damage mapping

19. Add markers to the map with NOTE, EXISTING, LIMIT and STOP severities.
20. Delete an individual marker and confirm numbering updates.
21. Upload photographs and confirm local previews and photo counts.
22. Confirm required photo count rises to 12 for paint correction, ceramic or biohazard work.
23. Mark an item STOP without a note and evidence reference; finalization must fail.
24. Add a note and evidence reference; that validation must pass.

## E. Authorization and finalization

25. Attempt finalization with no VIN or plate; it must fail.
26. Attempt finalization with no service; it must fail.
27. Attempt finalization with unanswered visible checkpoints; it must fail.
28. Attempt finalization without all acknowledgements; it must fail.
29. Attempt finalization without both signatures; it must fail.
30. Add a STOP finding; manager review = Yes and manager name must be required.
31. Select Biohazard with no manager review; finalization must fail.
32. Complete all requirements and finalize; all editing controls except export/print must disable.
33. Save/export the finalized payload and verify status = FINALIZED with a timestamp.
34. Confirm finalized records cannot be overwritten by Save Draft.
35. Production test: database trigger/function rejects edits to the parent finalized inspection report.

## F. Quote and pricing

36. Select multiple services and edit prices.
37. Change currency between PHP, CAD and USD.
38. Confirm the quote table and summary total update.
39. Confirm the authorization increase limit is persisted in JSON.
40. Production test: server recalculates totals rather than trusting client values.

## G. Privacy, roles and history

41. Customer can read their finalized report but not another customer’s report.
42. Assigned shop/inspector can edit drafts but not finalized reports.
43. Public vehicle listings display only explicitly publishable summary fields—not signatures, customer contact data or private evidence.
44. Photo evidence is served through expiring signed URLs.
45. Finalization creates a VIN/chassis vehicle-history event and links the work order/appointment.
46. A correction creates a new addendum that references the original report; it does not mutate the original.
