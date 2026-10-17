import { describe, expect, it, vi } from "vitest";
import { matchesPendingSignupEmail } from "./signup-pending-identity";

const sessionEmail = "qa@example.invalid";

describe("pending signup email privacy binding", () => {
  it("matches an own canonical email after trimming and case folding both values", () => {
    expect(
      matchesPendingSignupEmail({ email: " \tQA@Example.Invalid\n" }, " qa@EXAMPLE.invalid "),
    ).toBe(true);
  });

  it("accepts the own legacy alias only when canonical email is absent", () => {
    expect(
      matchesPendingSignupEmail({ personal_email: " QA@Example.Invalid " }, sessionEmail),
    ).toBe(true);
    expect(
      matchesPendingSignupEmail(
        { email: sessionEmail, personal_email: "other@example.invalid" },
        sessionEmail,
      ),
    ).toBe(true);
  });

  for (const [label, email] of [
    ["undefined", undefined],
    ["null", null],
    ["number", 7],
    ["boolean", false],
    ["array", [sessionEmail]],
    ["object", { value: sessionEmail }],
    ["empty", ""],
    ["whitespace", " \t\n "],
    ["different account", "other@example.invalid"],
  ] as const) {
    it("does not rescue a present canonical " + label + " with the legacy alias", () => {
      expect(matchesPendingSignupEmail({ email, personal_email: sessionEmail }, sessionEmail)).toBe(
        false,
      );
    });
  }

  it("rejects missing and blank legacy identities", () => {
    for (const pending of [{}, { personal_email: "" }, { personal_email: " \t\n " }]) {
      expect(matchesPendingSignupEmail(pending, sessionEmail)).toBe(false);
    }
  });

  for (const [label, pending] of [
    ["undefined", undefined],
    ["null", null],
    ["boolean", true],
    ["number", 7],
    ["NaN", Number.NaN],
    ["string", sessionEmail],
    ["symbol", Symbol("pending")],
    ["bigint", 7n],
    ["function", () => sessionEmail],
    ["array", [sessionEmail]],
    ["array with own email", Object.assign([], { email: sessionEmail })],
  ] as const) {
    it("refuses a non-record pending " + label, () => {
      expect(matchesPendingSignupEmail(pending, sessionEmail)).toBe(false);
    });
  }

  for (const [label, value] of [
    ["undefined", undefined],
    ["null", null],
    ["boolean", false],
    ["number", 7],
    ["array", [sessionEmail]],
    ["object", { email: sessionEmail }],
    ["empty", ""],
    ["whitespace", " \t\n "],
  ] as const) {
    it("refuses a malformed session email " + label, () => {
      expect(matchesPendingSignupEmail({ email: sessionEmail }, value)).toBe(false);
    });
  }

  it("does not coerce object values into email strings", () => {
    const stringify = vi.fn(() => sessionEmail);
    const objectEmail = { toString: stringify };
    expect(matchesPendingSignupEmail({ email: objectEmail }, sessionEmail)).toBe(false);
    expect(matchesPendingSignupEmail({ personal_email: objectEmail }, sessionEmail)).toBe(false);
    expect(matchesPendingSignupEmail({ email: sessionEmail }, objectEmail)).toBe(false);
    expect(stringify).not.toHaveBeenCalled();
  });

  it("refuses inherited canonical and legacy identities", () => {
    expect(matchesPendingSignupEmail(Object.create({ email: sessionEmail }), sessionEmail)).toBe(
      false,
    );
    expect(
      matchesPendingSignupEmail(Object.create({ personal_email: sessionEmail }), sessionEmail),
    ).toBe(false);
  });

  it("ignores an inherited canonical property when an own legacy data field exists", () => {
    const inheritedGetter = vi.fn(() => {
      throw new Error("Inherited email getter must not run");
    });
    const prototype = Object.defineProperty({}, "email", { get: inheritedGetter });
    const pending = Object.defineProperty(Object.create(prototype), "personal_email", {
      value: sessionEmail,
    });
    expect(matchesPendingSignupEmail(pending, sessionEmail)).toBe(true);
    expect(inheritedGetter).not.toHaveBeenCalled();
  });

  it("refuses an own canonical accessor without invoking it or falling back", () => {
    const getter = vi.fn(() => {
      throw new Error("Canonical email getter must not run");
    });
    const pending = Object.defineProperty({ personal_email: sessionEmail }, "email", {
      get: getter,
    });
    expect(matchesPendingSignupEmail(pending, sessionEmail)).toBe(false);
    expect(getter).not.toHaveBeenCalled();
  });

  it("refuses an own legacy accessor without invoking it", () => {
    const getter = vi.fn(() => {
      throw new Error("Legacy email getter must not run");
    });
    const pending = Object.defineProperty({}, "personal_email", { get: getter });
    expect(matchesPendingSignupEmail(pending, sessionEmail)).toBe(false);
    expect(getter).not.toHaveBeenCalled();
  });

  it("never reads the legacy accessor when canonical email is present", () => {
    const getter = vi.fn(() => {
      throw new Error("Unused legacy email getter must not run");
    });
    const matching = Object.defineProperty({ email: sessionEmail }, "personal_email", {
      get: getter,
    });
    const mismatching = Object.defineProperty(
      { email: "other@example.invalid" },
      "personal_email",
      { get: getter },
    );
    expect(matchesPendingSignupEmail(matching, sessionEmail)).toBe(true);
    expect(matchesPendingSignupEmail(mismatching, sessionEmail)).toBe(false);
    expect(getter).not.toHaveBeenCalled();
  });

  it("refuses setter-only canonical and legacy accessors", () => {
    const setter = vi.fn();
    const canonical = Object.defineProperty({ personal_email: sessionEmail }, "email", {
      set: setter,
    });
    const legacy = Object.defineProperty({}, "personal_email", { set: setter });
    expect(matchesPendingSignupEmail(canonical, sessionEmail)).toBe(false);
    expect(matchesPendingSignupEmail(legacy, sessionEmail)).toBe(false);
    expect(setter).not.toHaveBeenCalled();
  });

  it("accepts own non-enumerable data fields and null-prototype records", () => {
    const canonical = Object.defineProperty(Object.create(null), "email", { value: sessionEmail });
    const legacy = Object.defineProperty(Object.create(null), "personal_email", {
      value: sessionEmail,
    });
    expect(matchesPendingSignupEmail(canonical, sessionEmail)).toBe(true);
    expect(matchesPendingSignupEmail(legacy, sessionEmail)).toBe(true);
    expect(matchesPendingSignupEmail(Object.create(null), sessionEmail)).toBe(false);
    expect(
      matchesPendingSignupEmail({ email: sessionEmail, hasOwnProperty: null }, sessionEmail),
    ).toBe(true);
  });

  it("keeps plus tags and dots literal rather than applying provider alias rules", () => {
    expect(matchesPendingSignupEmail({ email: "qa+pilot@example.invalid" }, sessionEmail)).toBe(
      false,
    );
    expect(matchesPendingSignupEmail({ email: sessionEmail }, "qa+pilot@example.invalid")).toBe(
      false,
    );
    expect(matchesPendingSignupEmail({ email: "q.a@example.invalid" }, sessionEmail)).toBe(false);
    expect(matchesPendingSignupEmail({ email: sessionEmail }, "q.a@example.invalid")).toBe(false);
    expect(
      matchesPendingSignupEmail(
        { email: " QA+Pilot@Example.Invalid " },
        "qa+pilot@example.invalid",
      ),
    ).toBe(true);
  });

  it("does not invent email-format or account authority checks", () => {
    expect(matchesPendingSignupEmail({ email: " fixture-account " }, "FIXTURE-ACCOUNT")).toBe(true);
    expect(matchesPendingSignupEmail({ email: "qa @example.invalid" }, "qa @example.invalid")).toBe(
      true,
    );
    expect(matchesPendingSignupEmail({ email: "qa @example.invalid" }, sessionEmail)).toBe(false);
    expect(
      matchesPendingSignupEmail(
        { email: sessionEmail, shop_id: "untrusted", role: "owner" },
        sessionEmail,
      ),
    ).toBe(true);
  });
});
