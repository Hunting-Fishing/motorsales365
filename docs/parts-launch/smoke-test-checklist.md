# Smoke-test checklist (preview)

- [ ] `/parts` loads; four division tabs switch the guide and reference cards.
- [ ] Search `CR7HSA`, `k16ru11`, `P550008`, `stanley` — correct reference cards appear.
- [ ] Every reference card shows "Reference only — no verified supplier offer", Price/Stock/ETA "Unknown", "Illustration", a manufacturer source link and the verified date; no cart/buy button.
- [ ] "Request this part from suppliers" opens `/wanted-parts/new` with title and keywords prefilled and a not-an-order notice. Do not submit in production.
- [ ] Approved network offers section shows loading → error ("not out of stock") or empty state; never a fake zero.
- [ ] Footer has no "Registered in the Philippines" / "DPA-compliant" text.
- [ ] `/parts/supplier-demo` shows the synthetic banner, four demo rows, JPY separate from PHP, "Distance unknown" for Warehouse C, "quote required" for C and D; sorting and quantity work; page has `noindex`.
- [ ] `/partners/parts` checklist switches between PH and international lists; downloads work; "View supplier demo" link works. Do not submit test inquiries to production.
- [ ] `/partners/parts/onboarding` has no file inputs.
- [ ] `/admin/parts/supplier-import` (admin): template upload → 0 rows; a file with bad rows shows row errors, quarantine and duplicates; "Nothing was saved." is displayed; report download escapes formulas.
