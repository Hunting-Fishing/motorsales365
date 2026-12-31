# 365 B2B parts dispatch pilot

Scope: one Philippine supplier and one receiving Associate business per order.
This adds manual tracking to supplier-to-business delivery. It does not book
couriers, calculate freight, confirm carrier delivery, sell to consumers, collect
payments, or send parts to a customer's address.

## Staging setup and acceptance

1. Apply the tracked dispatch migration on a non-production Supabase project
   first. Deploy its matching website build after the migration; the Parts
   Operations query needs the new order-to-dispatch relationship.
2. Use two synthetic active Associates and a third unrelated business. Approve
   publication for the supplier and enable Courier or Local delivery under
   **Inventory → Edit item → Inventory → Network fulfillment** on a
   priced, in-stock test item. Set up a buyer branch with its street address,
   city and province in **Parts Operations → Locations**. Keep the receiving
   branch's existing network visibility switch off if it is not public.
   Use fake addresses and waybills only.
3. From **Parts Network**, submit to that branch. In the supplier workspace,
   accept, pick and mark ready. Record dispatch with the carrier and waybill.
   Confirm the supplier's stock drops once, the order moves to Shipped, and
   the buyer sees tracking in **Parts Operations → Orders & transfers**.
4. As the buyer, receive part or all of the shipment. Confirm the destination
   inventory and audit trail, then exercise discrepancy, return and warranty
   flows. Verify ordinary staff, unrelated businesses and public visitors do
   not see the dispatch address. Confirm existing pickup and transfer flows.

## Before accepting real orders

- Name the seller of record and decide invoicing, tax, freight, settlement,
  refund and warranty ownership. Publish signed supplier terms and an agreed
  support and escalation process. See the
  [Parts Partner Network Plan](365_PARTS_PARTNER_NETWORK_PLAN.md) gates.
- Confirm partner stock freshness, service areas, lead times, pricing, and
  carrier arrangements. Set a named pilot cohort and volume limits. Keep
  payment and carrier booking out of the app until those workflows are approved.
- After this pilot, the next distinct path is supplier-to-customer fulfillment:
  explicit buyer consent, minimum address disclosure, seller identity and
  returns, shipment events, then payment and reconciliation. Keep each gate
  separate from ordinary branch delivery.
