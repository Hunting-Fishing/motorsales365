/**
 * Client-side privacy binding for the pending signup handoff, not authorization.
 * A leftover form must not be applied to a different signed-in account. Missing
 * or malformed identities stay pending; only the Auth/server path can establish
 * trusted account, session, role or tenant authority.
 */
export function matchesPendingSignupEmail(pending: unknown, sessionEmail: unknown): boolean {
  if (!pending || typeof pending !== "object" || Array.isArray(pending)) return false;
  if (typeof sessionEmail !== "string") return false;

  // Legacy payloads may carry only personal_email. An explicitly present email
  // is canonical: an empty, invalid-type or mismatching value cannot be rescued
  // by a different alias. Read own data only, without invoking accessors.
  const key = Object.prototype.hasOwnProperty.call(pending, "email") ? "email" : "personal_email";
  const descriptor = Object.getOwnPropertyDescriptor(pending, key);
  if (!descriptor || !Object.prototype.hasOwnProperty.call(descriptor, "value")) return false;
  const pendingEmail: unknown = descriptor.value;
  if (typeof pendingEmail !== "string") return false;

  const normalizedPending = pendingEmail.trim().toLowerCase();
  const normalizedSession = sessionEmail.trim().toLowerCase();
  return (
    normalizedPending.length > 0 &&
    normalizedSession.length > 0 &&
    normalizedPending === normalizedSession
  );
}
