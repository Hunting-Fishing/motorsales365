# Conditional Logic Matrix — Pre-Detail / Car Wash

| Trigger | Additional module / behavior | Blocking controls |
|---|---|---|
| Vinyl wrap or PPF | Film age, lifted edges, bubbles, cuts, discoloration, adhesive, heat and pressure limits | STOP requires note + evidence; no clay/compound/polish without written approval |
| Matte or satin finish | Uniformity, oil marks, chemical staining, water spots, accidental glossing, matte-safe product plan | Automatic/tunnel method triggers manager review |
| Existing ceramic coating | Brand/age, warranty, hydrophobicity, water spots, high spots, failure, compatible chemistry | Abrasive polishing requires authorization |
| Fresh or repainted finish | Cure age, painter instructions, softness, blend edges, solvent defects, product limits | Pressure, solvent, wax/sealant limits must be documented |
| Soft-top roof | Material, seams, rear window, seals, drains, leak history and operation | No high pressure at seams; leak history can force manager review |
| EV / PHEV / hybrid | Charge port, charging state, HV labels, frunk, battery cooling intake, underbody shield and move instructions | Vehicle must be disconnected from charging; protect HV and cooling areas |
| Pickup / ute | Bed contents, liner, coating, tonneau, drains, tailgate and accessories | Contents must be removed or documented |
| Engine-bay service | Temperature, leaks, intake, battery, alternator, fuse box, coils, ECU and aftermarket wiring | Fuel leak, hot engine or unsafe wiring blocks service |
| Underbody service | Clearance, loose panels, leaks, rust, coating, sensors and exhaust heat | Active leaks or unsafe clearance block service |
| Interior service | Seats, tears, belts, carpets, headliner, screens, switchgear, moisture and personal data | Wet/moldy interior can require contamination protocol |
| Paint correction | Decontamination, controlled-light inspection, paint thickness, edges, test spot and target result | Thin/unknown paint or unsafe edges require manager approval |
| Ceramic service | Panel preparation, environment, batch, cure plan, aftercare and warranty registration | Cure environment and customer aftercare must be confirmed |
| Biohazard service | Isolation, sharps sweep, PPE, ventilation, disinfectant, waste and specialist approval | Always requires manager review and customer authorization |
| Headlight restoration | External/internal damage, cracks, prior repairs, masking and UV protection | Internal damage and cracking are excluded from guaranteed result |

## State semantics

- **CLEAR** — no visible concern affecting the requested service.
- **EXISTING** — pre-existing wear or damage documented before service.
- **LIMIT** — service method, product or achievable result must be restricted.
- **STOP** — do not proceed until manager review and written resolution.
- **N/A** — checkpoint does not apply.

Only currently visible modules count toward completion and finalization.
