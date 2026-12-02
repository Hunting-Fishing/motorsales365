# 365 Motorcycle Inspection Conditional Logic Matrix

The digital prototype and production configuration now change the visible checklist and measurement fields when the powertrain, final drive, or cooling type changes.

| Selection | Automatically shown | Irrelevant fields hidden |
|---|---|---|
| Chain | Slack, alignment, lubrication, tight spots, elongation, front/rear sprockets, master link, guide/guard | CVT, external-belt and shaft-specific fields |
| External drive belt | Belt wear/cracking, tension/deflection, contamination, pulley condition/alignment, guards | Chain, CVT and shaft-specific fields |
| Scooter / CVT | CVT case/filter, belt width/wear/interval, variator, rollers/sliders, centrifugal clutch, clutch bell, take-off operation, final-reduction oil | Chain, external-belt and shaft-specific fields |
| Shaft | Final-drive oil, leaks/seals, boot, spline/play, bearings, noise, breather/plugs | Chain and belt-specific fields |
| Liquid-cooled | Coolant, radiator, cap, hoses/clamps, water pump, fan and temperature warnings | Air-cooled-specific fields |
| Air-cooled | Cooling fins, airflow obstructions, shrouds, contamination and overheating evidence | Coolant/radiator-specific fields |
| Oil-cooled | Oil cooler, lines, leaks, airflow and temperature warnings | Liquid/air-specific fields |
| Battery electric | Traction battery SOH/enclosure/mounting, charge port, charger, HV/LV wiring, motor/controller, isolation/insulation warnings, thermal history and regenerative braking | Engine displacement, fuel, oil, exhaust and combustion-only checks |

Changing **Powertrain**, **Final drive**, or **Cooling** re-renders the form immediately while preserving already entered data. Finalization requires at least 80% of the currently visible checkpoints to be assessed.
