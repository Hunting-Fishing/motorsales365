# 365 MotorSales — Supplier & Inventory Readiness Pack
Version 2026-12-30 | Commercial discussion material, not a signed agreement

## What we are preparing
A multi-supplier sourcing network for automotive, motorcycle, truck and workshop products. Independent sellers retain inventory ownership and prices. The intended customer experience compares the same manufacturer part number, selling unit, pack and condition across fulfillment locations.

The current pilot includes product references, a clearly fictional comparison demonstration and browser-only CSV validation. These do not establish stock availability, seller approval, automatic CRM synchronization, working international checkout or an agency relationship. Geographic scope covers Africa, Antarctica, Asia, Europe, North America, Oceania and South America. Country selection is an inquiry preference; each route is separately approved. Antarctic requests are specialist, quotation-only inquiries.

## Our first request to your business
Please supply your dealer/wholesale application or requirements, proposed contracting entity, online-resale policy and a permitted 25–100-row sample product/stock file. Identify each dispatch warehouse separately. We seek a limited pilot, not an exclusive distributorship or an unapproved use of your catalog.

Please confirm:
- Which products, brands, territories, marketplaces and seller websites may use the data, photos, fitment and trademarks; whether sublicense/display to participating sellers is permitted.
- Which locations actually hold stock; available-to-promise definition, stock update frequency, order acceptance cutoffs and API/CSV documentation.
- Selling units, pack sizes, minimum quantities, retail versus account-specific trade pricing, currency and tax basis. Private costs and negotiated wholesale tiers must not be public.
- Whether you support one-order direct fulfillment, neutral/reseller packaging and tracking; dispatch service levels, partial shipment, cancellation and reservation rules.
- Domestic and international shipping arrangements, Incoterms where agreed, seller/exporter/importer roles, taxes/duties, restrictions, warranty, core charges, returns and claims.
- Payment, refund and reconciliation responsibilities. No commissions, exclusivity, credit terms or volume commitments are established by this pack.

## Registration and private documentation
Initial inquiry collects business contact information only. Prepare company registration, relevant business/tax documents and signatory authority for a verified private review channel. Country-specific requirements must be confirmed. Philippine-only certificates are not demanded from foreign applicants in the initial form. Never put identity scans, tax certificates, bank information or API credentials into public notes or a public repository.

## CSV field dictionary
UTF-8, optional BOM, comma-separated, quoted fields supported. Maximum 2 MiB and 5,000 data rows per preview. All column headings below are mandatory; optional values may be empty. Decimal point is `.` and country/currency codes are uppercase. Validation is local only; no row is uploaded or activated.

| Field | Meaning and pilot rule |
|---|---|
| supplier_id | Supplier-owned stable sample identifier; assigned to a verified organization before production import. |
| location_code | Unique dispatch branch/warehouse code within that supplier. |
| supplier_sku | Stock identifier unique within supplier and location; do not confuse with manufacturer part number. |
| manufacturer | Exact manufacturer/brand identity, subject to catalog review. |
| manufacturer_part_number | Exact part number; preserve punctuation and leading zeroes. |
| title | Short original or authorized product name. |
| domain | automotive, motorcycle, truck or tools. |
| condition | new, used or remanufactured. |
| unit | Selling unit, such as set, pair or each; must be confirmed. |
| pack_quantity | Whole number of base pieces in a selling unit, minimum 1. |
| ship_from_country | Warehouse dispatch country/territory ISO alpha-2 code. Not manufacturer origin or company registration. |
| ships_to_countries | Explicit intended destination codes separated by semicolons, such as PH;US;CA. No worldwide wildcard. This does not authorize a route. |
| currency | ISO currency code for unit_price; no currency conversion is inferred. |
| unit_price | Non-negative decimal price per selling unit. |
| tax_basis | inclusive, exclusive or unknown. Unknown is quarantined. |
| available_qty | Whole selling units available to promise in this pilot. |
| stock_as_of | ISO timestamp with timezone, e.g. 2026-12-30T05:00:00Z. Refresh this value on real feeds. |
| lead_time_hours | Reported dispatch lead time, not delivery ETA. |
| minimum_order_quantity | Whole selling units, minimum 1. |
| rights_status | pending, granted or denied; supplier-declared only. |
| online_resale_permission | pending, yes or no; independent verification required. |
| permission_reference | Non-secret contract/evidence reference; never upload the contract into a public field. |
| product_source_url | HTTPS provenance reference without credentials; not automatically fetched. |
| image_url | Optional HTTPS image URL; use only with granted image rights. Not fetched during preview. |
| image_permission_reference | Required for an image to leave quarantine; independent review still required. |
| latitude / longitude | Optional valid coordinate pair for the dispatch site; approximate distance only. |
| warranty_terms | Brief authorized terms/reference or explicit 'unconfirmed' for commercial review. |
| return_terms | Brief authorized terms/reference or explicit 'unconfirmed' for commercial review. |

## Validation results
Invalid means correct structural, numeric, code, duplicate, timestamp or security errors. Quarantined means review rights, stale stock, provenance, tax basis, image permission or specialist destination handling. Review required means structurally valid, NOT supplier-approved or saleable. The pilot uses a conservative 24-hour freshness threshold; production requires a supplier-specific policy. A file is also subject to server-side validation, database duplicate detection and permission checks before any future import.

## How the pilot treats price and delivery
Prices are compared within one currency and identical selling units. Unknown shipping or duties are not treated as zero. Shipping/arrival quotes must match quantity, destination and expiry. A dispatch promise is not a delivery estimate. Distance is approximate straight-line distance from a consenting user's location, not a road route. Public data with missing currency, origin, pack or minimum quantity is labelled unconfirmed.

## Suggested limited pilot
Agree one supplier, one dispatch location, one destination route and 25–100 authorized products. Verify one sample order, cancellation, shipment/tracking, receipt, refund and return before widening coverage. No forecast or minimum purchase is promised by 365 in this proposal.
