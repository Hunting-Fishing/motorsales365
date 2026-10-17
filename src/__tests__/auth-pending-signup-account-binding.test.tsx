/**
 * Actual AuthProvider + actual pending applier with synthetic SDK/session/mail.
 * This proves client handoff binding only, not real Auth, RLS, native membership,
 * session freshness, account ownership, email delivery or browser acceptance.
 */
import React, { type ReactNode } from "react";
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type SyntheticUser = {
  id: string;
  email?: string;
  email_confirmed_at: string | null;
  user_metadata: Record<string, unknown>;
};
type SyntheticSession = { user: SyntheticUser };
type Listener = (event: string, session: SyntheticSession | null) => void;
type Row = Record<string, unknown>;
type Read = { projection: string; uid: string };
type Update = { patch: Row; uid: string };
type ApplyResponse = { ok: boolean; updated?: number };

const synthetic = vi.hoisted(() => ({
  listeners: new Set<Listener>(),
  profileReads: [] as Read[],
  profileUpdates: [] as Update[],
  roleReads: [] as string[],
  row: {} as Row,
  applyPending: vi.fn<(request: { data: Row }) => Promise<ApplyResponse>>(),
  sendMail: vi.fn<(request: unknown) => Promise<{ ok: boolean }>>(),
  fetch: vi.fn(() => Promise.reject(new Error("Unexpected synthetic network request"))),
  stopActivity: vi.fn(),
  markActive: vi.fn(),
  unsubscribe: vi.fn(),
  profileCompletion: vi.fn(() => Promise.resolve({ complete: true, missing: [] })),
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: {
      getSession: vi.fn(() => Promise.resolve({ data: { session: null }, error: null })),
      getUser: vi.fn(() => Promise.resolve({ data: { user: null }, error: null })),
      refreshSession: vi.fn(() => Promise.resolve({ data: { session: null }, error: null })),
      signOut: vi.fn(() => Promise.resolve({ error: null })),
      onAuthStateChange: (listener: Listener) => {
        synthetic.listeners.add(listener);
        return {
          data: {
            subscription: {
              unsubscribe: () => {
                synthetic.listeners.delete(listener);
                synthetic.unsubscribe();
              },
            },
          },
        };
      },
    },
    from: (table: string) => {
      if (table === "user_roles") {
        return {
          select: (projection: string) => {
            if (projection !== "role") throw new Error("Unexpected role projection");
            return {
              eq: (column: string, uid: string) => {
                if (column !== "user_id") throw new Error("Unexpected role binding");
                synthetic.roleReads.push(uid);
                return Promise.resolve({ data: [{ role: "user" }], error: null });
              },
            };
          },
        };
      }
      if (table !== "profiles") throw new Error(`Unexpected synthetic table: ${table}`);
      return {
        select: (projection: string) => ({
          eq: (column: string, uid: string) => {
            if (column !== "id") throw new Error("Unexpected profile read binding");
            return {
              maybeSingle: () => {
                synthetic.profileReads.push({ projection, uid });
                const data = Object.fromEntries(
                  projection.split(",").map((key) => [key.trim(), synthetic.row[key.trim()]]),
                );
                return Promise.resolve({ data, error: null });
              },
            };
          },
        }),
        update: (patch: Row) => ({
          eq: (column: string, uid: string) => {
            if (column !== "id") throw new Error("Unexpected profile update binding");
            synthetic.profileUpdates.push({ patch: { ...patch }, uid });
            Object.assign(synthetic.row, patch);
            return Promise.resolve({ data: null, error: null });
          },
        }),
      };
    },
  },
}));

// Keep both production pending paths real. Only their transport is synthetic.
vi.mock("@/lib/signup-pending.functions", () => ({
  applyPendingSignupProfile: (request: { data: Row }) => synthetic.applyPending(request),
}));
vi.mock("@/lib/email/send", () => ({
  sendTransactionalEmail: (request: unknown) => synthetic.sendMail(request),
}));
vi.mock("@/lib/session-policy", () => ({
  beginActivityTracking: () => synthetic.stopActivity,
  clearLastActive: vi.fn(),
  isStandalonePWA: () => false,
  isWebIdleExpired: () => false,
  markActive: () => synthetic.markActive(),
}));
vi.mock("@/lib/profile-completion.functions", () => ({
  checkProfileCompletion: () => synthetic.profileCompletion(),
}));
vi.mock("@/lib/referral", () => ({
  getVisitorId: () => undefined,
  getCreditedCode: () => undefined,
  getCreditedSource: () => "direct",
}));
vi.mock("@/lib/attribution.functions", () => ({ linkPostAuthAttribution: vi.fn() }));
vi.mock("sonner", () => ({
  toast: {
    error: vi.fn(() => "synthetic-toast"),
    dismiss: vi.fn(),
    success: vi.fn(),
    info: vi.fn(),
    warning: vi.fn(),
  },
}));

import { AuthProvider, useAuth } from "@/hooks/use-auth";
import { applyPendingIfAny, SIGNUP_PENDING_KEY } from "@/lib/signup-pending";

const accountId = "00000000-0000-4000-8000-000000000017";
const accountEmail = "controlled-qa@example.invalid";
const roleProjection = "seller_type, full_name";
const welcomeProjection = "full_name, welcome_email_sent_at";
const pendingVerification =
  "phone_e164, personal_email, street_address, postal_code, business_address, business_postal_code";
const releaseRequests: Array<() => void> = [];

function wrapper({ children }: { children: ReactNode }) {
  return <AuthProvider>{children}</AuthProvider>;
}

function currentUser(email: string | undefined = accountEmail): SyntheticUser {
  return {
    id: accountId,
    email,
    email_confirmed_at: "2026-10-17T00:00:00.000Z",
    user_metadata: {},
  };
}

async function settleProviderTimers() {
  // Run the actual deferred legacy callback and its promise continuations, not
  // an arbitrary wall-clock sleep or the provider's unrelated 8-second timers.
  for (let index = 0; index < 4; index += 1) {
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1);
    });
  }
}

async function mountWithStash(
  raw: string,
  email: string | undefined = accountEmail,
  event = "INITIAL_SESSION",
) {
  localStorage.setItem(SIGNUP_PENDING_KEY, raw);
  const view = renderHook(() => useAuth(), { wrapper });
  expect(synthetic.listeners.size).toBe(1);
  await act(async () => {
    for (const listener of synthetic.listeners) listener(event, { user: currentUser(email) });
  });
  await settleProviderTimers();
  expect(view.result.current.user?.id).toBe(accountId);
  expect(view.result.current.loading).toBe(false);
  expect(view.result.current.realRoles).toEqual(["user"]);
  return view;
}

function pendingReads() {
  return synthetic.profileReads.filter(
    ({ projection }) => projection !== roleProjection && projection !== welcomeProjection,
  );
}

function holdModernRequest() {
  let resolve!: (value: ApplyResponse) => void;
  const promise = new Promise<ApplyResponse>((done) => {
    resolve = done;
  });
  synthetic.applyPending.mockImplementationOnce(() => promise);
  const release = () => resolve({ ok: true, updated: 1 });
  releaseRequests.push(release);
  return release;
}

const blockedCases: Array<{ name: string; raw: string; email?: string; missingEmail?: boolean }> = [
  {
    name: "another account's email",
    raw: JSON.stringify({ email: "other-account@example.invalid", first_name: "Wrong account" }),
  },
  { name: "no identifying field", raw: JSON.stringify({ first_name: "Unbound" }) },
  {
    name: "canonical mismatch despite a matching legacy alias",
    raw: JSON.stringify({ email: "other@example.invalid", personal_email: accountEmail }),
  },
  {
    name: "blank canonical email despite a matching legacy alias",
    raw: JSON.stringify({ email: "  ", personal_email: accountEmail }),
  },
  {
    name: "wrong-type canonical email despite a matching legacy alias",
    raw: JSON.stringify({ email: 17, personal_email: accountEmail }),
  },
  {
    name: "missing session email",
    raw: JSON.stringify({ email: accountEmail }),
    missingEmail: true,
  },
  { name: "blank session email", raw: JSON.stringify({ email: accountEmail }), email: "  " },
  { name: "malformed JSON", raw: '{"email":' },
  { name: "null JSON", raw: "null" },
  { name: "boolean JSON", raw: "true" },
  { name: "numeric JSON", raw: "17" },
  { name: "string JSON", raw: JSON.stringify(accountEmail) },
  { name: "array JSON", raw: JSON.stringify([{ email: accountEmail }]) },
];

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-10-17T04:00:00.000Z"));
  localStorage.clear();
  sessionStorage.clear();
  synthetic.listeners.clear();
  synthetic.profileReads.length = 0;
  synthetic.profileUpdates.length = 0;
  synthetic.roleReads.length = 0;
  synthetic.row = {
    seller_type: "private",
    full_name: "Corrected QA Name",
    first_name: "Corrected",
    last_name: null,
    personal_email: "corrected-contact@example.invalid",
    phone_e164: "+639999999999",
    street_address: "Corrected synthetic address",
    postal_code: null,
    business_address: null,
    business_postal_code: null,
    welcome_email_sent_at: "2026-10-16T00:00:00.000Z",
  };
  synthetic.applyPending.mockReset().mockResolvedValue({ ok: true, updated: 1 });
  synthetic.sendMail.mockReset().mockResolvedValue({ ok: true });
  synthetic.fetch.mockClear();
  synthetic.stopActivity.mockClear();
  synthetic.markActive.mockClear();
  synthetic.unsubscribe.mockClear();
  synthetic.profileCompletion.mockClear();
  vi.stubGlobal("fetch", synthetic.fetch);
});

afterEach(async () => {
  // Always settle the deliberately held modern call, including after a failed
  // assertion, so the real module's in-flight guard cannot leak across tests.
  await act(async () => {
    for (const release of releaseRequests.splice(0)) release();
    await Promise.resolve();
  });
  cleanup();
  expect(synthetic.listeners.size).toBe(0);
  vi.clearAllTimers();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  localStorage.clear();
  sessionStorage.clear();
});

describe("AuthProvider pending-signup account binding", () => {
  it.each(blockedCases)("preserves $name without either pending-profile path", async (testCase) => {
    const email = testCase.missingEmail ? undefined : (testCase.email ?? accountEmail);
    // Avoid a default-parameter substitution when explicitly testing absence.
    const sessionUser = currentUser();
    sessionUser.email = email;
    localStorage.setItem(SIGNUP_PENDING_KEY, testCase.raw);
    const view = renderHook(() => useAuth(), { wrapper });
    await act(async () => {
      for (const listener of synthetic.listeners)
        listener("INITIAL_SESSION", { user: sessionUser });
    });
    await settleProviderTimers();

    expect(view.result.current.user?.id).toBe(accountId);
    expect(view.result.current.loading).toBe(false);
    expect(view.result.current.realRoles).toEqual(["user"]);
    expect(synthetic.roleReads).toEqual([accountId]);
    expect(
      synthetic.profileReads.filter(({ projection }) => projection === roleProjection),
    ).toEqual([{ projection: roleProjection, uid: accountId }]);
    expect(pendingReads()).toEqual([]);
    expect(synthetic.profileUpdates).toEqual([]);
    expect(synthetic.applyPending).not.toHaveBeenCalled();
    expect(localStorage.getItem(SIGNUP_PENDING_KEY)).toBe(testCase.raw);
    expect(synthetic.sendMail).not.toHaveBeenCalled();
    expect(synthetic.fetch).not.toHaveBeenCalled();
  });

  it("also binds a later SIGNED_IN callback without suppressing ordinary auth work", async () => {
    const raw = JSON.stringify({ email: "different@example.invalid", first_name: "Other" });
    await mountWithStash(raw, accountEmail, "SIGNED_IN");
    expect(pendingReads()).toEqual([]);
    expect(synthetic.profileUpdates).toEqual([]);
    expect(synthetic.applyPending).not.toHaveBeenCalled();
    expect(synthetic.profileCompletion).toHaveBeenCalledTimes(1);
    expect(synthetic.markActive).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem(SIGNUP_PENDING_KEY)).toBe(raw);
    expect(synthetic.fetch).not.toHaveBeenCalled();
  });

  it.each([
    { name: "canonical case/whitespace", identity: { email: "  CONTROLLED-QA@EXAMPLE.INVALID  " } },
    { name: "personal_email-only legacy payload", identity: { personal_email: accountEmail } },
  ])("keeps the existing missing-field/verification behavior for $name", async ({ identity }) => {
    const release = holdModernRequest();
    const raw = JSON.stringify({
      ...identity,
      intent: "buyer",
      full_name: "Pending QA Name",
      first_name: "Pending",
      last_name: "Only Missing Last Name",
      phone: "09171234567",
      street_address: "Pending address must not replace a correction",
      postal_code: "1000",
      region: "Synthetic Region",
      province: "Synthetic Province",
      city: "Synthetic City",
      is_business: false,
    });
    await mountWithStash(raw, "  controlled-qa@example.invalid  ");

    expect(synthetic.applyPending).toHaveBeenCalledTimes(1);
    expect(pendingReads()).toHaveLength(2);
    expect(pendingReads()[0].projection).toMatch(/^personal_email, phone_e164,/);
    expect(pendingReads()[1]).toEqual({ projection: pendingVerification, uid: accountId });
    expect(synthetic.profileUpdates).toEqual([
      {
        uid: accountId,
        patch: {
          signup_intent: "buyer",
          signup_city: "Synthetic City",
          signup_region: "Synthetic Region",
          signup_province: "Synthetic Province",
          last_name: "Only Missing Last Name",
          postal_code: "1000",
        },
      },
    ]);
    expect(synthetic.row).toMatchObject({
      full_name: "Corrected QA Name",
      first_name: "Corrected",
      personal_email: "corrected-contact@example.invalid",
      phone_e164: "+639999999999",
      street_address: "Corrected synthetic address",
      last_name: "Only Missing Last Name",
      postal_code: "1000",
    });
    // The modern request is still held: this clear must come from the actual
    // legacy verification path, not a mocked helper or early modern success.
    expect(localStorage.getItem(SIGNUP_PENDING_KEY)).toBeNull();
    expect(synthetic.sendMail).not.toHaveBeenCalled();
    expect(synthetic.fetch).not.toHaveBeenCalled();
    await act(async () => release());
  });

  it("does not suppress the independent existing welcome flow for a blocked stash", async () => {
    synthetic.row.welcome_email_sent_at = null;
    let acknowledgedAt: string | undefined;
    synthetic.sendMail.mockImplementationOnce(async () => {
      acknowledgedAt = new Date().toISOString();
      return { ok: true };
    });
    const raw = JSON.stringify({ email: "another@example.invalid", first_name: "Wrong" });
    await mountWithStash(raw);
    expect(pendingReads()).toEqual([]);
    expect(synthetic.applyPending).not.toHaveBeenCalled();
    expect(synthetic.sendMail).toHaveBeenCalledExactlyOnceWith({
      templateName: "signup-welcome",
      recipientEmail: accountEmail,
      idempotencyKey: `welcome-${accountId}`,
      templateData: { name: "Corrected" },
    });
    expect(acknowledgedAt).toMatch(/^2026-10-17T04:00:00\.\d{3}Z$/);
    expect(synthetic.profileUpdates).toEqual([
      { uid: accountId, patch: { welcome_email_sent_at: acknowledgedAt } },
    ]);
    expect(localStorage.getItem(SIGNUP_PENDING_KEY)).toBe(raw);
    expect(synthetic.fetch).not.toHaveBeenCalled();
  });
});

describe("real applyPendingIfAny account guard", () => {
  it.each(blockedCases)(
    "preserves $name before transport or payload application",
    async (testCase) => {
      const email = testCase.missingEmail ? undefined : (testCase.email ?? accountEmail);
      localStorage.setItem(SIGNUP_PENDING_KEY, testCase.raw);
      const result = await applyPendingIfAny(
        { user: { id: accountId, email } },
        { maxAttempts: 1 },
      );
      expect(result.ok).toBe(false);
      expect(synthetic.applyPending).not.toHaveBeenCalled();
      expect(synthetic.profileReads).toEqual([]);
      expect(synthetic.profileUpdates).toEqual([]);
      expect(localStorage.getItem(SIGNUP_PENDING_KEY)).toBe(testCase.raw);
      expect(synthetic.fetch).not.toHaveBeenCalled();
    },
  );

  it.each([
    { name: "normalized canonical email", identity: { email: "  CONTROLLED-QA@EXAMPLE.INVALID " } },
    { name: "legacy-only personal email", identity: { personal_email: accountEmail } },
  ])("applies $name once and clears only after successful acknowledgment", async ({ identity }) => {
    const release = holdModernRequest();
    const raw = JSON.stringify({
      ...identity,
      first_name: "Synthetic",
      saved_at: 17,
      agreed: true,
      full_name: "Client-only synthetic name",
      phone: "09171234567",
      ref_code: "  SYNTHETIC-REF  ",
    });
    localStorage.setItem(SIGNUP_PENDING_KEY, raw);
    const outcome = applyPendingIfAny(
      { user: { id: accountId, email: " controlled-qa@example.invalid  " } },
      { maxAttempts: 1 },
    );
    expect(synthetic.applyPending).toHaveBeenCalledExactlyOnceWith({
      data: { ...identity, first_name: "Synthetic", referral_code: "SYNTHETIC-REF" },
    });
    expect(localStorage.getItem(SIGNUP_PENDING_KEY)).toBe(raw);
    expect(await applyPendingIfAny({ user: { id: accountId, email: accountEmail } })).toEqual({
      ok: false,
      reason: "in_flight",
    });
    release();
    expect(await outcome).toEqual({ ok: true, updated: 1 });
    expect(localStorage.getItem(SIGNUP_PENDING_KEY)).toBeNull();
    expect(synthetic.profileReads).toEqual([]);
    expect(synthetic.profileUpdates).toEqual([]);
    expect(synthetic.applyPending).toHaveBeenCalledTimes(1);
    expect(synthetic.fetch).not.toHaveBeenCalled();
  });

  it("preserves the stash after one bounded transport failure and releases its in-flight guard", async () => {
    const raw = JSON.stringify({ email: accountEmail, first_name: "Synthetic" });
    localStorage.setItem(SIGNUP_PENDING_KEY, raw);
    synthetic.applyPending.mockRejectedValueOnce(new Error("Synthetic transport refusal"));
    expect(
      await applyPendingIfAny({ user: { id: accountId, email: accountEmail } }, { maxAttempts: 1 }),
    ).toEqual({ ok: false, reason: "failed", attempts: 1, error: "Synthetic transport refusal" });
    expect(synthetic.applyPending).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem(SIGNUP_PENDING_KEY)).toBe(raw);
    expect(
      await applyPendingIfAny({ user: { id: accountId, email: accountEmail } }, { maxAttempts: 1 }),
    ).toEqual({
      ok: true,
      updated: 1,
    });
    expect(synthetic.applyPending).toHaveBeenCalledTimes(2);
    expect(localStorage.getItem(SIGNUP_PENDING_KEY)).toBeNull();
    expect(synthetic.fetch).not.toHaveBeenCalled();
  });
});
