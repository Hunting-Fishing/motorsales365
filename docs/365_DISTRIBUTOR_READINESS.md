# Distributor readiness — proposed implementation and procurement checklist
Do not activate live commerce until existing Parts and Platform program gates are met. Extend existing catalog, inventory locations, orders and reservations rather than duplicate them.

## Buyer experience acceptance criteria
- Search by manufacturer + part number, alternate number or domain-specific fitment; never merge different brands/conditions on number alone.
- One canonical product, multiple offers by supplier and branch. Show quantity available, timestamp, unit price/currency, condition, warranty, pickup eligibility, distance from consented delivery location, shipping quote and ETA range. Unknown values explicitly unknown.
- Sort by delivered total, item price, distance or arrival; exclude insufficient stock and unapproved offers. Separate overseas dispatch from domestic inventory; quote landed cost or RFQ before checkout.
- Test same product at three branches, different prices, stale stock, missing coordinates, unavailable carrier, split shipment, concurrent orders and cancellation.
- CRM and seller website orders share atomic inventory reservations with idempotency; approved opt-in publication only. No exposure of supplier cost or private customer data.
- External CSV/API feeds require SKU mapping, feed timestamps, validation, quarantine and revocation. Never infer fitment.
- Separate buyer, recipient, seller, shipper and importer/exporter; support direct-to-recipient only after contractual approval. Carrier booking, tracking, returns, payout reconciliation and tax responsibilities must pass end-to-end tests.
- Supplier onboarding: legal entity, country, branches, categories, catalog rights, resale permission, fulfillment capability, trade pricing, MOQ, currency, warranty, returns, payment and settlement, country-specific documents. Secure private document handling; no public storage.
- Admin procurement tracker: prospect, contact, application URL, evidence date, documents required, owner, status, follow-up, catalog/API capability, approved territories and commercial restrictions. No prospect shown as approved without review.

## Initial acquisition leads (public program pages, checked 2026-12-29)
| Country | Prospect | Application / contact | Known requirements / caveat |
|---|---|---|---|
| PH | Yohingco | https://www.yohingco.com/ | sales@yohingco.com; motorcycle wholesale; request trade application |
| PH | Valivast | https://valivast.com/dealers/ | Dealer inquiry; 09479979219 |
| PH | Pyrakam | https://www.pyrakam.com/ | prkcorpph@gmail.com; motorcycle wholesale |
| JP | AutoAddictionJapan | https://autoaddictionjapan.com/en/ | Dealer application; optional dropship; JPY 50,000 initial order, physical office/store, prepaid |
| JP | Japanparts | https://www.japanparts.com/contact/wholesaleform/ | JPY 100,000 prior 12-month purchases; company and website; annual minimum |
| JP | Webike | https://www.webike.net/helpdesk/faq/36725/ | Wholesale application; Philippine eligibility unconfirmed |
| TW | Webike Taiwan Export | https://exp.webike.tw/en/service/dealer/join | Export membership, form, business license and card to biz@webike.tw |
| TW | TTS | https://shop.ttsshops.com/en/wholesale | Dealer account/RFQ |
| TW | MOTRIX | https://motrix-moto.com/ | B2B motorcycle exporter; request terms |
| TW | EKS | https://www.eks.com.tw/ | B2B motorcycle exporter; request terms |
| CN | CAP | https://capchinatruckspares.com/distributors/ | Market, brands, volumes, territory; negotiate |
| CN | CHIRON | https://chirontruckparts.com/recruitment-agents/ | Distributor recruitment; local licenses |
| CN | Shuotuo | https://www.shuotuotrade.com/solutions/distributors/ | RFQ with part list, quantity, destination |

Warehouse capacity, actual inventory, marketplace resale rights, API access and direct fulfillment are unverified unless expressly contracted. No applications submitted.

## Procurement request
Ask for dealer application, wholesale agreement, sample price/stock feed, API docs, product image and fitment license, online marketplace permission, dropship policy, warehouse list, MOQ, Incoterms, dispatch SLA, return/warranty terms and sample order. Prepare company registration, tax registration, business address, representative authority, website and realistic forecast; do not fabricate trading history or volumes.
