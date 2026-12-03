export type ListingExpiryState = "unknown" | "expired" | "expiring-soon" | "future";

// Presentation only: compare absolute milliseconds at the caller's render time.
// This does not change a listing's stored status or publication eligibility.
export function getListingExpiryState(
  expiresAt: string | null | undefined,
  now: number,
): ListingExpiryState {
  if (!expiresAt || !Number.isFinite(now)) return "unknown";
  const expires = new Date(expiresAt).getTime();
  if (!Number.isFinite(expires)) return "unknown";
  const remaining = expires - now;
  if (remaining <= 0) return "expired";
  return remaining < 7 * 24 * 60 * 60 * 1000 ? "expiring-soon" : "future";
}
