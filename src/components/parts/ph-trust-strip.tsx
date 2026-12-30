/** Seller-dependent information, not an unconditional platform promise. */
export function PhTrustStrip(){
  return <div className="grid gap-2 rounded-xl border border-border bg-card p-3 text-xs sm:grid-cols-4" aria-label="Purchasing checks"><p><strong>Fitment</strong><br/>Confirm exact application</p><p><strong>Payments</strong><br/>Seller/account dependent</p><p><strong>Delivery</strong><br/>Quote and route required</p><p><strong>Returns</strong><br/>Review supplier terms</p></div>;
}
