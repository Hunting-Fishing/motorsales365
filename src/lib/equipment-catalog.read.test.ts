// @vitest-environment node
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HEAVY_EQUIPMENT_MAKES } from "@/data/vehicles";
import { getEquipmentCatalog, type EquipmentCatalogResult } from "./equipment-catalog.functions";

type Registration = { method: string; handler: (() => Promise<EquipmentCatalogResult>) | null };
const state = vi.hoisted(() => ({
  registrations: [] as Registration[],
  createClient: vi.fn<(...args: unknown[]) => unknown>(),
  forbidden: vi.fn(() => {
    throw new Error("Real SDK/Auth/admin/provider/Storage/write I/O forbidden.");
  }),
  fetch: vi.fn(() => {
    throw new Error("Fetch forbidden.");
  }),
}));
vi.mock("@tanstack/react-start", () => ({
  createServerFn: ({ method }: { method: string }) => {
    const entry: Registration = { method, handler: null };
    state.registrations.push(entry);
    return {
      handler: (handler: () => Promise<EquipmentCatalogResult>) => {
        entry.handler = handler;
        return handler;
      },
    };
  },
}));
vi.mock("@supabase/supabase-js", () => ({
  createClient: (...args: unknown[]) => state.createClient(...args),
}));
vi.mock("@/integrations/supabase/auth-middleware", () => ({
  requireSupabaseAuth: state.forbidden,
}));
vi.mock("@/integrations/supabase/client", () => ({
  get supabase() {
    return state.forbidden();
  },
}));
vi.mock("@/integrations/supabase/client.server", () => ({
  get supabaseAdmin() {
    return state.forbidden();
  },
}));
vi.mock("ai", () => ({ generateText: state.forbidden }));
vi.mock("@ai-sdk/openai-compatible", () => ({ createOpenAICompatible: state.forbidden }));

const url = "https://wjxaajgvddtrxxtocxen.supabase.co";
const key = "sb_publishable_SYNTHETIC_EQUIPMENT_TEST_ONLY";
const message = "Equipment catalog could not be loaded.";
const tables = ["equipment_brands", "equipment_attachments"] as const;
type Table = (typeof tables)[number];
type Call = { table: Table; method: string; args: unknown[] };
const row = (n = 1) => ({ id: `option-${n}`, name: `Option ${n}`, sort_order: n, is_active: true });
const response = (data: unknown, error: unknown = null) => ({ data, error });
function wire(
  outcomes: Record<Table, unknown> = {
    equipment_brands: response([row()]),
    equipment_attachments: response([row(2)]),
  },
  throwAt?: { table: Table; method: string },
) {
  const calls: Call[] = [];
  const client = {
    from: (table: Table) => {
      if (!tables.includes(table)) return state.forbidden();
      const chain: Record<string, unknown> = {};
      const record = (method: string, args: unknown[]) => {
        calls.push({ table, method, args });
        if (throwAt?.table === table && throwAt.method === method)
          throw new Error("PRIVATE BUILDER");
        return chain;
      };
      record("from", [table]);
      for (const method of ["select", "eq", "order", "limit"])
        chain[method] = (...args: unknown[]) => record(method, args);
      for (const method of ["insert", "update", "upsert", "delete", "rpc"])
        chain[method] = state.forbidden;
      chain.then = (yes: (value: unknown) => unknown, no: (reason: unknown) => unknown) =>
        Promise.resolve(outcomes[table]).then(yes, no);
      return chain;
    },
    auth: new Proxy({}, { get: () => state.forbidden() }),
    storage: { from: state.forbidden },
    rpc: state.forbidden,
    channel: state.forbidden,
  };
  state.createClient.mockReturnValue(client);
  return { calls, client };
}
const run = () => state.registrations[0].handler!();
async function generic(promise: Promise<unknown>) {
  let failure: unknown;
  try {
    await promise;
  } catch (error) {
    failure = error;
  }
  expect(failure).toBeInstanceOf(Error);
  expect((failure as Error).message).toBe(message);
  return failure;
}

describe("equipment catalog anonymous GET (synthetic SDK transport)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    state.createClient.mockReset();
    vi.stubEnv("SUPABASE_URL", url);
    vi.stubEnv("SUPABASE_PUBLISHABLE_KEY", key);
    vi.stubGlobal("fetch", state.fetch);
  });
  afterEach(() => {
    expect(state.forbidden).not.toHaveBeenCalled();
    expect(state.fetch).not.toHaveBeenCalled();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });
  it("registers one GET and reads only both fixed active public catalogs with exact vectors/DTO", async () => {
    expect(state.registrations).toHaveLength(1);
    expect(state.registrations[0].method).toBe("GET");
    expect(state.registrations[0].handler).toBe(getEquipmentCatalog);
    const transport = wire();
    expect(await run()).toEqual({
      brands: [{ id: "option-1", name: "Option 1" }],
      attachments: [{ id: "option-2", name: "Option 2" }],
    });
    expect(state.createClient).toHaveBeenCalledExactlyOnceWith(url, key, {
      auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    });
    expect(transport.calls).toEqual(
      tables.flatMap((table) => [
        { table, method: "from", args: [table] },
        { table, method: "select", args: ["id,name,sort_order,is_active"] },
        { table, method: "eq", args: ["is_active", true] },
        { table, method: "order", args: ["sort_order", { ascending: true }] },
        { table, method: "order", args: ["id", { ascending: true }] },
        { table, method: "limit", args: [201] },
      ]),
    );
  });
  it("accepts genuine complete empty catalogs without a static fallback", async () => {
    wire({ equipment_brands: response([]), equipment_attachments: response([]) });
    expect(await run()).toEqual({ brands: [], attachments: [] });
  });
  it("builds fresh anonymous requests and copied option results without shared provider mutation", async () => {
    const source = Object.freeze(row());
    wire({
      equipment_brands: response(Object.freeze([source])),
      equipment_attachments: response([]),
    });
    const first = await run();
    first.brands[0].name = "LOCAL MUTATION";
    const second = await run();
    expect(state.createClient).toHaveBeenCalledTimes(2);
    expect(second.brands).toEqual([{ id: "option-1", name: "Option 1" }]);
    expect(first.brands).not.toBe(second.brands);
    expect(first.brands[0]).not.toBe(second.brands[0]);
    expect(source.name).toBe("Option 1");
  });
  it("accepts exactly200 rows per catalog and preserves database order and stable human names", async () => {
    const rows = Array.from({ length: 200 }, (_, n) => Object.freeze(row(n + 1))).reverse();
    wire({ equipment_brands: response(rows), equipment_attachments: response(rows) });
    const result = await run();
    expect(result.brands).toEqual(rows.map(({ id, name }) => ({ id, name })));
    expect(result.attachments).toEqual(result.brands);
    expect(result.attachments).not.toBe(result.brands);
  });
  it("dispatches both reads and waits for the complete aggregate before rejecting either source", async () => {
    let resolve!: (value: unknown) => void;
    const pending = new Promise((done) => {
      resolve = done;
    });
    const transport = wire({
      equipment_brands: response(null, new Error("PRIVATE")),
      equipment_attachments: pending,
    });
    let settled = false;
    const outcome = run().then(
      () => {
        settled = true;
      },
      (error: unknown) => {
        settled = true;
        return error;
      },
    );
    await Promise.resolve();
    await Promise.resolve();
    expect(transport.calls.filter(({ method }) => method === "from")).toHaveLength(2);
    expect(settled).toBe(false);
    resolve(response([row()]));
    const failure = await outcome;
    expect(failure).toBeInstanceOf(Error);
    expect((failure as Error).message).toBe(message);
  });
  it("snapshots each admitted own field once and never reads raw/private extras", async () => {
    const source: Record<string, unknown> = {};
    const reads = new Map<string, number>();
    for (const [field, value] of Object.entries(row()))
      Object.defineProperty(source, field, {
        get: () => {
          reads.set(field, (reads.get(field) ?? 0) + 1);
          return value;
        },
      });
    for (const field of [
      "raw",
      "attributes",
      "user_id",
      "contact",
      "private_notes",
      "subscriptions",
    ])
      Object.defineProperty(source, field, {
        get: () => {
          throw new Error("PRIVATE EXTRA");
        },
      });
    wire({
      equipment_brands: response([Object.freeze(source)]),
      equipment_attachments: response([]),
    });
    expect(await run()).toEqual({
      brands: [{ id: "option-1", name: "Option 1" }],
      attachments: [],
    });
    expect([...reads.entries()]).toEqual(Object.keys(row()).map((field) => [field, 1]));
  });
  it("rejects throwing selected getters with fresh generic errors, never partial data", async () => {
    const privateError = new Error("PRIVATE GETTER");
    const bad = { ...row(2) };
    Object.defineProperty(bad, "name", {
      get: () => {
        throw privateError;
      },
    });
    wire({ equipment_brands: response([row(), bad]), equipment_attachments: response([row()]) });
    const first = await generic(run());
    const second = await generic(run());
    expect(first).not.toBe(privateError);
    expect(second).not.toBe(privateError);
    expect(second).not.toBe(first);
  });
  it.each([
    "wrong URL",
    "missing URL",
    "blank key",
    "legacy JWT",
    "secret key",
    "missing key",
    "invalid publishable",
  ])("rejects %s configuration before client construction", async (mode) => {
    if (mode === "wrong URL") vi.stubEnv("SUPABASE_URL", "https://equipment.invalid");
    if (mode === "missing URL") vi.stubEnv("SUPABASE_URL", undefined);
    if (mode === "blank key") vi.stubEnv("SUPABASE_PUBLISHABLE_KEY", "");
    if (mode === "legacy JWT") vi.stubEnv("SUPABASE_PUBLISHABLE_KEY", "eyJ.SYNTHETIC.JWT");
    if (mode === "secret key") vi.stubEnv("SUPABASE_PUBLISHABLE_KEY", "sb_secret_SYNTHETIC_ONLY");
    if (mode === "missing key") vi.stubEnv("SUPABASE_PUBLISHABLE_KEY", undefined);
    if (mode === "invalid publishable")
      vi.stubEnv("SUPABASE_PUBLISHABLE_KEY", "sb_publishable_bad key");
    await generic(run());
    expect(state.createClient).not.toHaveBeenCalled();
  });
  it.each(
    tables.flatMap((table) =>
      ["provider", "transport", "builder", "nonarray"].map((mode) => ({ table, mode })),
    ),
  )("rejects $table $mode failure as a whole result without retries", async ({ table, mode }) => {
    const outcomes: Record<Table, unknown> = {
      equipment_brands: response([row()]),
      equipment_attachments: response([row(2)]),
    };
    const failure = new Error("PRIVATE SOURCE FAILURE");
    outcomes[table] =
      mode === "transport"
        ? Promise.reject(failure)
        : response(mode === "nonarray" ? null : [row()], mode === "provider" ? failure : null);
    wire(outcomes, mode === "builder" ? { table, method: "select" } : undefined);
    expect(await generic(run())).not.toBe(failure);
    expect(state.createClient).toHaveBeenCalledTimes(1);
  });
  it.each(["missing data", "inherited data", "missing error", "inherited error"])(
    "rejects incomplete provider envelope %s",
    async (mode) => {
      for (const table of tables) {
        const value: Record<string, unknown> = response([row()]);
        const field = mode.endsWith("data") ? "data" : "error";
        const retained = value[field];
        delete value[field];
        if (mode.startsWith("inherited")) Object.setPrototypeOf(value, { [field]: retained });
        wire({
          equipment_brands: response([]),
          equipment_attachments: response([]),
          [table]: value,
        });
        await generic(run());
      }
    },
  );
  it.each([
    "missing id",
    "inherited id",
    "missing name",
    "inherited name",
    "missing order",
    "missing active",
    "array row",
    "null row",
    "uppercase id",
    "long id",
    "empty name",
    "padded name",
    "long name",
    "nonstring name",
    "negative order",
    "fractional order",
    "nonfinite order",
    "inactive",
    "string active",
    "duplicate id",
    "duplicate name",
    "sparse row",
    "overflow",
  ])("rejects malformed/ambiguous catalog rows: %s", async (mode) => {
    for (const table of tables) {
      const value: Record<string, unknown> = { ...row() };
      let rows: unknown[] = [value];
      const missing = mode.includes("id")
        ? "id"
        : mode.includes("name")
          ? "name"
          : mode.endsWith("order")
            ? "sort_order"
            : "is_active";
      if (mode.startsWith("missing") || mode.startsWith("inherited")) {
        const old = value[missing];
        delete value[missing];
        if (mode.startsWith("inherited")) Object.setPrototypeOf(value, { [missing]: old });
      }
      if (mode === "array row") rows = [[]];
      if (mode === "null row") rows = [null];
      if (mode === "uppercase id") value.id = "Uppercase";
      if (mode === "long id") value.id = "a".repeat(81);
      if (mode === "empty name") value.name = "";
      if (mode === "padded name") value.name = " Name ";
      if (mode === "long name") value.name = "a".repeat(101);
      if (mode === "nonstring name") value.name = 123;
      if (mode === "negative order") value.sort_order = -1;
      if (mode === "fractional order") value.sort_order = 1.5;
      if (mode === "nonfinite order") value.sort_order = Infinity;
      if (mode === "inactive") value.is_active = false;
      if (mode === "string active") value.is_active = "true";
      if (mode === "duplicate id") rows = [row(), { ...row(2), id: row().id }];
      if (mode === "duplicate name") rows = [row(), { ...row(2), name: row().name.toUpperCase() }];
      if (mode === "sparse row") rows = new Array(1);
      if (mode === "overflow") rows = Array.from({ length: 201 }, (_, n) => row(n + 1));
      wire({
        equipment_brands: response([]),
        equipment_attachments: response([]),
        [table]: response(rows),
      });
      await generic(run());
    }
  });
});

const candidate = readFileSync(
  new URL("../../docs/candidates/EQUIPMENT_CATALOG.sql", import.meta.url),
  "utf8",
);
const expectedBrands = [
  "Caterpillar",
  "Komatsu",
  "Hitachi",
  "Kobelco",
  "Volvo CE",
  "Doosan",
  "Hyundai CE",
  "JCB",
  "Case CE",
  "John Deere",
  "Bobcat",
  "Toyota Industrial",
  "Mitsubishi Forklift",
  "Kubota",
  "Sany",
  "XCMG",
  "LiuGong",
];
describe("PRIVATE UNAPPLIED equipment catalog candidate (isolated synthetic SQL only)", () => {
  it("limits candidate DDL/privileges to two new catalogs and preserves source-backed seed provenance", () => {
    expect(candidate).toContain("PRIVATE UNAPPLIED CANDIDATE");
    expect(candidate.match(/CREATE TABLE public\.[a-z_]+/g)).toEqual([
      "CREATE TABLE public.equipment_brands",
      "CREATE TABLE public.equipment_attachments",
    ]);
    expect(
      candidate.match(/FOR SELECT TO anon, authenticated USING \(is_active = true\)/g),
    ).toHaveLength(2);
    expect(candidate).not.toMatch(
      /SECURITY DEFINER|CREATE FUNCTION|CREATE ROLE|GRANT ALL|FOR INSERT|FOR UPDATE|FOR DELETE|auth\.|public\.listings/i,
    );
    expect(
      HEAVY_EQUIPMENT_MAKES.filter(({ make }) => make !== "Other").map(({ make }) => make),
    ).toEqual(expectedBrands);
    for (const name of expectedBrands) expect(candidate).toContain(`'${name}'`);
    expect(candidate).not.toContain("'Other'");
    for (const pair of [
      "('bucket', 'Bucket', 10)",
      "('fork', 'Fork', 20)",
      "('hammer', 'Hammer', 30)",
    ])
      expect(candidate).toContain(pair);
  });
  it("creates only fresh in-memory tables, exercises active-only synthetic roles/withheld writes, and always closes", async () => {
    const db = new PGlite(); // No URL, datadir, hosted connection, Auth provider or native sessions.
    try {
      await db.exec(
        "CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN; GRANT USAGE ON SCHEMA public TO anon, authenticated;",
      );
      await db.exec(candidate);
      expect(
        (
          await db.query<{ name: string }>(
            "SELECT name FROM public.equipment_brands ORDER BY sort_order, id",
          )
        ).rows.map(({ name }) => name),
      ).toEqual(expectedBrands);
      expect(
        (
          await db.query<{ name: string }>(
            "SELECT name FROM public.equipment_attachments ORDER BY sort_order, id",
          )
        ).rows.map(({ name }) => name),
      ).toEqual(["Bucket", "Fork", "Hammer"]);
      await db.exec(
        "INSERT INTO public.equipment_brands (id,name,is_active) VALUES ('inactive-brand','Inactive brand',false); INSERT INTO public.equipment_attachments (id,name,is_active) VALUES ('inactive-attachment','Inactive attachment',false);",
      );
      const metadata = await db.query<{
        relname: string;
        relrowsecurity: boolean;
        relforcerowsecurity: boolean;
      }>(
        "SELECT relname,relrowsecurity,relforcerowsecurity FROM pg_class WHERE oid IN ('public.equipment_brands'::regclass,'public.equipment_attachments'::regclass) ORDER BY relname",
      );
      expect(metadata.rows).toEqual([
        { relname: "equipment_attachments", relrowsecurity: true, relforcerowsecurity: true },
        { relname: "equipment_brands", relrowsecurity: true, relforcerowsecurity: true },
      ]);
      for (const role of ["anon", "authenticated"]) {
        await db.exec(`SET ROLE ${role}`);
        expect(
          (
            await db.query<{ name: string }>(
              "SELECT name FROM public.equipment_brands ORDER BY sort_order,id",
            )
          ).rows.map(({ name }) => name),
        ).toEqual(expectedBrands);
        expect(
          (
            await db.query<{ name: string }>(
              "SELECT name FROM public.equipment_attachments ORDER BY sort_order,id",
            )
          ).rows.map(({ name }) => name),
        ).toEqual(["Bucket", "Fork", "Hammer"]);
        for (const table of tables) {
          for (const statement of [
            `INSERT INTO public.${table} (id,name) VALUES ('forbidden','Forbidden')`,
            `UPDATE public.${table} SET name='Changed' WHERE id='bucket'`,
            `DELETE FROM public.${table} WHERE id='bucket'`,
            `TRUNCATE public.${table}`,
          ])
            await expect(db.exec(statement)).rejects.toMatchObject({ code: "42501" });
        }
        await db.exec("RESET ROLE");
      }
      await expect(
        db.exec(
          "INSERT INTO public.equipment_brands (id,name) VALUES ('duplicate-name','caterpillar')",
        ),
      ).rejects.toMatchObject({ code: "23505" });
      await expect(
        db.exec("INSERT INTO public.equipment_brands (id,name) VALUES ('Bad ID','Bad')"),
      ).rejects.toMatchObject({ code: "23514" });
    } finally {
      await db.close();
    }
  });
});
