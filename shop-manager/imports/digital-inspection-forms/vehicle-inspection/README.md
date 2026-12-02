# 365 Motor Sales — Digital Inspection System Package

Files:
- `inspection-form.html` — standalone interactive prototype. Open in Chrome/Edge.
- `supabase-inspections.sql` — additive database model, finalization function and baseline RLS policies.
- `inspection-template-config.json` — report types, status semantics, evidence rules and immutability rules.
- `LOVABLE_BUILD_PROMPT.md` — implementation prompt for the existing Lovable project.

Important integration notes:
1. Replace the prototype logo placeholder with the real supplied 365 logo asset.
2. Review all SQL foreign keys against existing `vehicles`, `profiles` and `work_orders` tables before running.
3. Do not run schema changes directly in production. Apply in a development Supabase branch/project, test migrations and RLS, then promote.
4. Keep inspection evidence in a private Storage bucket and use signed URLs.
5. Finalized reports should never be edited; create corrections/addenda.
6. The standalone prototype stores drafts in browser localStorage and exports JSON. It is a UX demonstration, not the production backend.
