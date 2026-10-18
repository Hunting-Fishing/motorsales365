import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  deleteListingDocument,
  getListingVerification,
  verifyListingDocuments,
} from "./listing-verification.functions";

type Handler = (options: unknown) => Promise<unknown>;
type Registration = {
  method: string;
  middleware: unknown[];
  validator: (value: unknown) => unknown;
  handler: Handler | null;
};
const state = vi.hoisted(() => ({
  registrations: [] as Registration[],
  auth: vi.fn(() => {
    throw new Error("Real Auth execution is forbidden.");
  }),
  ai: vi.fn(() => {
    throw new Error("AI execution is forbidden.");
  }),
  gateway: vi.fn(() => {
    throw new Error("AI gateway construction is forbidden.");
  }),
  sdk: vi.fn(() => {
    throw new Error("SDK construction/access is forbidden.");
  }),
  fetch: vi.fn(() => {
    throw new Error("Fetch is forbidden.");
  }),
  writes: vi.fn<(...args: unknown[]) => never>(() => {
    throw new Error("Writes/Storage are forbidden.");
  }),
}));
vi.mock("@tanstack/react-start", () => ({
  createServerFn: ({ method }: { method: string }) => {
    const entry: Registration = {
      method,
      middleware: [],
      validator: (value) => value,
      handler: null,
    };
    state.registrations.push(entry);
    const chain = {
      middleware: (values: unknown[]) => {
        entry.middleware = values;
        return chain;
      },
      inputValidator: (validator: (value: unknown) => unknown) => {
        entry.validator = validator;
        return chain;
      },
      handler: (handler: Handler) => {
        entry.handler = handler;
        return handler;
      },
    };
    return chain;
  },
}));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: state.auth }));
vi.mock("ai", () => ({ generateText: state.ai }));
vi.mock("@ai-sdk/openai-compatible", () => ({ createOpenAICompatible: state.gateway }));
vi.mock("@supabase/supabase-js", () => ({ createClient: state.sdk }));
vi.mock("@/integrations/supabase/client", () => ({
  get supabase() {
    return state.sdk();
  },
}));
vi.mock("@/integrations/supabase/client.server", () => ({
  get supabaseAdmin() {
    return state.sdk();
  },
}));

type Source = "verification" | "documents";
type Call = { source: Source; method: string; args: unknown[] };
type Scenario = {
  verification?: unknown;
  documents?: unknown;
  throwAt?: string;
  failure?: unknown;
};
const listingId = "a1000000-0000-4000-8000-000000000001";
const message = "LTO documents could not be loaded.";
const read = state.registrations[1];
const normalVerification = Object.freeze({
  status: "mismatch",
  mismatches_json: [],
  extracted_json: { synthetic: true },
  checked_at: null,
});
const normalDocument = Object.freeze({
  id: "synthetic-document",
  doc_type: "cr",
  storage_path: "synthetic/cr.jpg",
  mime_type: "image/jpeg",
  file_size: 123,
  uploaded_at: "2026-10-18T00:00:00.000Z",
});
const normalDocuments = Object.freeze([normalDocument]);
const response = (data: unknown, error: unknown = null) => ({ data, error });
const phaseNames = [
  "verification.from",
  "verification.select",
  "verification.eq",
  "verification.maybeSingle",
  "documents.from",
  "documents.select",
  "documents.eq",
  "documents.order",
];
function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}
function fixture(scenario: Scenario = {}) {
  const calls: Call[] = [];
  const outcomes: Record<Source, unknown> = {
    verification: Object.hasOwn(scenario, "verification")
      ? scenario.verification
      : response(normalVerification),
    documents: Object.hasOwn(scenario, "documents")
      ? scenario.documents
      : response(normalDocuments),
  };
  const record = (source: Source, method: string, args: unknown[]) => {
    calls.push({ source, method, args });
    if (scenario.throwAt === `${source}.${method}`)
      throw scenario.failure ?? new Error("PRIVATE BUILDER FAILURE");
  };
  const client = {
    from: (table: string) => {
      const source: Source = table === "listing_verifications" ? "verification" : "documents";
      if (!["listing_verifications", "listing_documents"].includes(table))
        return state.writes(table);
      record(source, "from", [table]);
      const chain = {
        select: (...args: unknown[]) => {
          record(source, "select", args);
          return chain;
        },
        eq: (...args: unknown[]) => {
          record(source, "eq", args);
          return chain;
        },
        maybeSingle: (...args: unknown[]) => {
          record(source, "maybeSingle", args);
          return Promise.resolve(outcomes[source]);
        },
        order: (...args: unknown[]) => {
          record(source, "order", args);
          return Promise.resolve(outcomes[source]);
        },
        insert: state.writes,
        update: state.writes,
        upsert: state.writes,
        delete: state.writes,
      };
      return chain;
    },
    storage: { from: state.writes },
    rpc: state.writes,
    auth: { getUser: state.auth },
  };
  const invoke = (data: unknown = { listingId }) =>
    read.handler!({ data, context: { supabase: client, userId: "synthetic-actor" } });
  return { calls, client, invoke };
}
async function caught(promise: Promise<unknown>) {
  try {
    await promise;
    throw new Error("Expected this synthetic read to reject.");
  } catch (error) {
    return error;
  }
}
async function generic(promise: Promise<unknown>) {
  const error = await caught(promise);
  expect(error).toBeInstanceOf(Error);
  expect((error as Error).message).toBe(message);
  return error;
}
const tick = () => new Promise((resolve) => setTimeout(resolve, 0));
beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal("fetch", state.fetch);
});
afterEach(() => {
  for (const mock of [state.auth, state.ai, state.gateway, state.sdk, state.fetch, state.writes])
    expect(mock).not.toHaveBeenCalled();
  vi.unstubAllGlobals();
});

describe("LTO verification server READ error/container contract (synthetic transport)", () => {
  it("retains GET/Auth/validator registration while neither write export runs", () => {
    expect(state.registrations).toHaveLength(3);
    expect(state.registrations.map((entry) => entry.method)).toEqual(["POST", "GET", "POST"]);
    expect(read.middleware).toEqual([state.auth]);
    expect(read.handler).toBe(getListingVerification);
    expect(state.registrations[0].handler).toBe(verifyListingDocuments);
    expect(state.registrations[2].handler).toBe(deleteListingDocument);
  });
  it.each([listingId, listingId.toUpperCase()])(
    "retains exact valid UUID %s and strips unrelated input keys",
    (id) => {
      const input = Object.freeze({ listingId: id, ignored: "not forwarded" });
      expect(read.validator(input)).toEqual({ listingId: id });
      expect(input).toEqual({ listingId: id, ignored: "not forwarded" });
    },
  );
  it.each([undefined, null, {}, { listingId: "not-a-uuid" }, { listingId: null }])(
    "rejects invalid UUID/input %# before handler work",
    (input) => {
      expect(() => read.validator(input)).toThrow();
    },
  );
  it("preserves all eight selected query vectors, exact listing binding, frozen DTO identities and result keys", async () => {
    const transport = fixture();
    const data = Object.freeze({ listingId });
    const value = (await transport.invoke(data)) as { verification: unknown; documents: unknown };
    expect(transport.calls).toEqual([
      { source: "verification", method: "from", args: ["listing_verifications"] },
      {
        source: "verification",
        method: "select",
        args: ["status,mismatches_json,extracted_json,checked_at"],
      },
      { source: "verification", method: "eq", args: ["listing_id", listingId] },
      { source: "verification", method: "maybeSingle", args: [] },
      { source: "documents", method: "from", args: ["listing_documents"] },
      {
        source: "documents",
        method: "select",
        args: ["id,doc_type,storage_path,mime_type,file_size,uploaded_at"],
      },
      { source: "documents", method: "eq", args: ["listing_id", listingId] },
      { source: "documents", method: "order", args: ["uploaded_at", { ascending: false }] },
    ]);
    expect(Object.keys(value)).toEqual(["verification", "documents"]);
    expect(value.verification).toBe(normalVerification);
    expect(value.documents).toBe(normalDocuments);
    expect((value.documents as unknown[])[0]).toBe(normalDocument);
    expect(data).toEqual({ listingId });
  });
  it("accepts genuine empty documents and exact verification null without fabricating rows", async () => {
    const documents = Object.freeze([]);
    const transport = fixture({ verification: response(null), documents: response(documents) });
    const value = (await transport.invoke()) as { verification: unknown; documents: unknown };
    expect(value.verification).toBeNull();
    expect(value.documents).toBe(documents);
  });
  it.each([
    new Date("2026-10-18T00:00:00.000Z"),
    Object.create(null),
    Object.freeze({ status: 7, mismatches_json: "legacy" }),
  ])(
    "preserves container-valid legacy verification/document contents %# without per-row validation",
    async (verification) => {
      const documents = Object.freeze([
        null,
        undefined,
        0,
        "legacy",
        Object.freeze({ malformed: true }),
      ]);
      const value = (await fixture({
        verification: response(verification),
        documents: response(documents),
      }).invoke()) as { verification: unknown; documents: unknown };
      expect(value.verification).toBe(verification);
      expect(value.documents).toBe(documents);
    },
  );
  it.each(phaseNames)("sanitizes builder throw at %s without a retry", async (throwAt) => {
    const failure = new Error("PRIVATE BUILDER DETAILS");
    const transport = fixture({ throwAt, failure });
    expect(await generic(transport.invoke())).not.toBe(failure);
    expect(transport.calls.map((call) => `${call.source}.${call.method}`)).toEqual(
      phaseNames.slice(0, phaseNames.indexOf(throwAt) + 1),
    );
  });
  it.each(["verification", "documents"] as const)(
    "sanitizes %s transport rejection",
    async (source) => {
      const failure = new Error("PRIVATE TRANSPORT DETAILS");
      expect(await generic(fixture({ [source]: Promise.reject(failure) }).invoke())).not.toBe(
        failure,
      );
    },
  );
  it.each([
    ["verification", "PRIVATE PROVIDER"],
    ["documents", "PRIVATE PROVIDER"],
    ["verification", message],
    ["documents", message],
  ] as const)(
    "rejects whole read for %s provider error %s even with data",
    async (source, text) => {
      const provider = new Error(text);
      const data = source === "verification" ? normalVerification : normalDocuments;
      expect(await generic(fixture({ [source]: response(data, provider) }).invoke())).not.toBe(
        provider,
      );
    },
  );
  it.each([
    ["verification", "data"],
    ["verification", "error"],
    ["documents", "data"],
    ["documents", "error"],
  ] as const)("sanitizes %s result %s getter failures", async (source, field) => {
    const failure = new Error("PRIVATE RESULT GETTER");
    const value = response(source === "verification" ? normalVerification : normalDocuments);
    Object.defineProperty(value, field, {
      get: () => {
        throw failure;
      },
    });
    expect(await generic(fixture({ [source]: value }).invoke())).not.toBe(failure);
  });
  it.each([undefined, [], "legacy", 0, false, () => {}].map((data) => ({ data })))(
    "rejects non-null non-object/array verification container %#",
    async ({ data }) => {
      await generic(fixture({ verification: response(data) }).invoke());
    },
  );
  it.each([undefined, null, {}, "legacy", 0, false])(
    "rejects non-array documents container %#",
    async (data) => {
      await generic(fixture({ documents: response(data) }).invoke());
    },
  );
  it.each([
    ["verification", undefined],
    ["verification", null],
    ["verification", "malformed envelope"],
    ["documents", undefined],
    ["documents", null],
    ["documents", "malformed envelope"],
  ] as const)("sanitizes malformed %s transport envelope %#", async (source, value) => {
    await generic(fixture({ [source]: value }).invoke());
  });
  it("starts both selected queries before awaiting and waits for both results", async () => {
    const verification = deferred<unknown>();
    const documents = deferred<unknown>();
    const transport = fixture({ verification: verification.promise, documents: documents.promise });
    let settled = false;
    const pending = transport.invoke().then((value) => {
      settled = true;
      return value;
    });
    expect(transport.calls.map((call) => `${call.source}.${call.method}`)).toEqual(phaseNames);
    await tick();
    expect(settled).toBe(false);
    verification.resolve(response(normalVerification));
    await tick();
    expect(settled).toBe(false);
    documents.resolve(response(normalDocuments));
    expect(await pending).toEqual({ verification: normalVerification, documents: normalDocuments });
  });
  it.each(["verification", "documents"] as const)(
    "does not publish partial success when deferred %s reports an error",
    async (source) => {
      const verification = deferred<unknown>();
      const documents = deferred<unknown>();
      const transport = fixture({
        verification: verification.promise,
        documents: documents.promise,
      });
      let settled = false;
      const pending = transport.invoke().then(
        (value) => {
          settled = true;
          return value;
        },
        (error: unknown) => {
          settled = true;
          throw error;
        },
      );
      const checked = generic(pending);
      const selected = source === "verification" ? verification : documents;
      const other = source === "verification" ? documents : verification;
      selected.resolve(
        response(source === "verification" ? normalVerification : normalDocuments, {
          message: "PRIVATE",
        }),
      );
      await tick();
      expect(settled).toBe(false);
      other.resolve(response(source === "verification" ? normalDocuments : normalVerification));
      await checked;
      expect(transport.calls).toHaveLength(8);
    },
  );
  it("emits a fresh fixed Error for each request rather than reusing a same-message failure", async () => {
    const failure = new Error(message);
    const transport = fixture({ throwAt: "verification.select", failure });
    const first = await generic(transport.invoke());
    const second = await generic(transport.invoke());
    expect(first).not.toBe(failure);
    expect(second).not.toBe(failure);
    expect(first).not.toBe(second);
  });
  it.each(["data getter", "context getter", "null argument"])(
    "retains raw prebody parameter-binding failure: %s",
    async (kind) => {
      const failure = new Error("RAW PREBODY");
      if (kind === "null argument") {
        const error = await caught(read.handler!(null));
        expect(error).toBeInstanceOf(TypeError);
        expect((error as Error).message).not.toBe(message);
        return;
      }
      const options = { data: { listingId }, context: { supabase: fixture().client } };
      Object.defineProperty(options, kind === "data getter" ? "data" : "context", {
        get: () => {
          throw failure;
        },
      });
      expect(await caught(read.handler!(options))).toBe(failure);
    },
  );
  it.each(["missing context", "supabase getter"])(
    "sanitizes in-body context failure: %s",
    async (kind) => {
      const context =
        kind === "missing context"
          ? undefined
          : Object.defineProperty({}, "supabase", {
              get: () => {
                throw new Error("PRIVATE CONTEXT");
              },
            });
      await generic(read.handler!({ data: { listingId }, context }));
    },
  );
});
