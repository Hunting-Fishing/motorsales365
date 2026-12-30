# Permissions and roles in the pilot code

| Surface | Who can use it | Writes? |
|---|---|---|
| `/parts` reference cards and guides | Public | No |
| `/parts` approved network offers | Public, via existing `searchNetworkStock` (public projection only; no base tables, no cost) | No |
| `/parts/supplier-demo` | Public, `noindex,nofollow`, not in sitemap | No |
| `/wanted-parts/new` prefill | Public form; posting requires sign-in (`requireSupabaseAuth`, unchanged) | Only when the signed-in user submits |
| `/partners/parts` inquiry | Public; existing `submitPartnerApplication` unchanged | Inserts an inquiry when submitted |
| `/partners/parts/onboarding` | Public; document upload removed; sends `documents: []` | Inserts an inquiry when submitted |
| `/admin/parts/supplier-import` | Admin only (admin layout + `/admin/parts` nav role `admin` + page check) | No — browser-only preview |

Existing order/inquiry dialogs on `/parts/network` keep their own gating; the
pilot links to them rather than bypassing them. No client-computed price is sent
to any order path.
