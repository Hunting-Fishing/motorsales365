import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import { getListingExpiryState, type ListingExpiryState } from "@/lib/listing-expiry";
import { Route } from "./dashboard.index";

type Listing = {
  id: string;
  title: string;
  price_php: number;
  status: string;
  plan: string;
  boost_until: string | null;
  view_count: number;
  published_at: string;
  created_at: string;
  expires_at: string | null | undefined;
  category_slug: string;
  listing_media: { url: string; type: string }[];
};
type ReadStep = { method: string; args: unknown[] };
type ReadTrace = { table: string; steps: ReadStep[]; settlements: number };
type ReadResult = { data: unknown[]; error: null };
type ReadQuery = {
  select: (...args: unknown[]) => ReadQuery;
  eq: (...args: unknown[]) => ReadQuery;
  order: (...args: unknown[]) => ReadQuery;
  in: (...args: unknown[]) => ReadQuery;
  gte: (...args: unknown[]) => ReadQuery;
  limit: (...args: unknown[]) => ReadQuery;
  update: (...args: unknown[]) => never;
  insert: (...args: unknown[]) => never;
  delete: (...args: unknown[]) => never;
  upsert: (...args: unknown[]) => never;
  then: (
    resolve?: ((result: ReadResult) => unknown) | null,
    reject?: ((reason: unknown) => unknown) | null,
  ) => Promise<unknown>;
};
const state = vi.hoisted(() => ({
  // Stable object identity is intentional: the actual route's read effect
  // depends on user, not only user.id. Reallocating this on render loops reads.
  user: { id: "synthetic-expiry-owner" },
  rows: [] as Listing[],
  traces: [] as ReadTrace[],
  from: vi.fn(),
  update: vi.fn(() => {
    throw new Error("Unexpected synthetic update");
  }),
  insert: vi.fn(() => {
    throw new Error("Unexpected synthetic insert");
  }),
  delete: vi.fn(() => {
    throw new Error("Unexpected synthetic delete");
  }),
  upsert: vi.fn(() => {
    throw new Error("Unexpected synthetic upsert");
  }),
  auth: vi.fn(() => {
    throw new Error("Unexpected synthetic Auth invocation");
  }),
  authAccess: vi.fn(),
  invoke: vi.fn(() => {
    throw new Error("Unexpected synthetic function invocation");
  }),
  rpc: vi.fn(() => {
    throw new Error("Unexpected synthetic RPC");
  }),
  storage: vi.fn(() => {
    throw new Error("Unexpected synthetic Storage access");
  }),
  channel: vi.fn(() => {
    throw new Error("Unexpected synthetic realtime channel");
  }),
  confirm: vi.fn(() => {
    throw new Error("Unexpected confirmation action");
  }),
  success: vi.fn(),
  error: vi.fn(),
}));
vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: unknown) => ({ options }),
  Link: ({
    to,
    params,
    children,
    ...props
  }: React.PropsWithChildren<
    { to: string; params?: Record<string, string> } & Omit<
      React.AnchorHTMLAttributes<HTMLAnchorElement>,
      "href"
    >
  >) => (
    <a
      {...props}
      href={to.replace(/\$([A-Za-z0-9_]+)/g, (_match, key: string) => params?.[key] ?? `$${key}`)}
    >
      {children}
    </a>
  ),
}));
vi.mock("@/hooks/use-auth", () => ({ useAuth: () => ({ user: state.user }) }));
// The complete SDK module is replaced; no real client construction, environment
// read, credentials, provider/Auth/Storage/realtime or mutation executes.
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: state.from,
    auth: new Proxy(
      {},
      {
        get: () => {
          state.authAccess();
          return state.auth;
        },
      },
    ),
    functions: { invoke: state.invoke },
    rpc: state.rpc,
    storage: { from: state.storage },
    channel: state.channel,
  },
}));
vi.mock("@/components/ui/confirm-dialog", () => ({ confirm: state.confirm }));
vi.mock("sonner", () => ({ toast: { success: state.success, error: state.error } }));
vi.mock("@/components/profile-completeness-banner", () => ({
  ProfileCompletenessBanner: () => null,
}));
vi.mock("@/components/boost-dialog", () => ({
  BoostDialog: ({ children }: React.PropsWithChildren) => <>{children}</>,
}));
vi.mock("@/components/listing-qr", () => ({
  ListingQr: ({ trigger }: { trigger: React.ReactNode }) => <>{trigger}</>,
}));
vi.mock("@/components/image-with-skeleton", () => ({
  ImageWithSkeleton: ({ alt }: { alt: string }) => <span role="img" aria-label={alt} />,
}));

const Page = Route.options.component as React.ComponentType;
const now = Date.parse("2026-10-18T00:00:00.000Z");
const day = 24 * 60 * 60 * 1000;
const week = 7 * day;
const iso = (offset: number) => new Date(now + offset).toISOString();
const forbidden = [
  state.update,
  state.insert,
  state.delete,
  state.upsert,
  state.auth,
  state.authAccess,
  state.invoke,
  state.rpc,
  state.storage,
  state.channel,
  state.confirm,
];
const allowedTables = new Set([
  "listings",
  "pricing_settings",
  "listing_likes",
  "favorites",
  "messages",
  "listing_views",
  "businesses",
]);

function read(table: string): ReadQuery {
  if (!allowedTables.has(table)) throw new Error(`Unexpected synthetic table: ${table}`);
  const trace: ReadTrace = { table, steps: [], settlements: 0 };
  state.traces.push(trace);
  const record = (method: string, args: unknown[]): ReadQuery => {
    trace.steps.push({ method, args });
    return query;
  };
  const query: ReadQuery = {
    select: (...args: unknown[]) => record("select", args),
    eq: (...args: unknown[]) => record("eq", args),
    order: (...args: unknown[]) => record("order", args),
    in: (...args: unknown[]) => record("in", args),
    gte: (...args: unknown[]) => record("gte", args),
    limit: (...args: unknown[]) => record("limit", args),
    update: state.update,
    insert: state.insert,
    delete: state.delete,
    upsert: state.upsert,
    then: (
      resolve?: ((result: ReadResult) => unknown) | null,
      reject?: ((reason: unknown) => unknown) | null,
    ) => {
      trace.settlements++;
      const data =
        table === "listings"
          ? state.rows
          : table === "pricing_settings"
            ? [{ key: "listing_expiry_days", value: 60 }]
            : [];
      return Promise.resolve({ data, error: null } as ReadResult).then(resolve, reject);
    },
  };
  return query;
}
function listing(
  expires_at: Listing["expires_at"],
  status = "active",
  id = "synthetic-expiry-listing",
): Listing {
  return {
    id,
    title: `Synthetic listing ${id}`,
    price_php: 250000,
    status,
    plan: "basic",
    boost_until: null,
    view_count: 3,
    published_at: "2026-10-01T00:00:00.000Z",
    created_at: "2026-10-01T00:00:00.000Z",
    expires_at,
    category_slug: "cars",
    listing_media: [],
  };
}
async function show(rows: Listing[]) {
  state.rows = rows;
  render(<Page />);
  for (const row of rows) {
    const link = await screen.findByRole("link", { name: row.title });
    const card = link.closest("div.rounded-xl");
    expect(card).not.toBeNull();
    if (!(card instanceof HTMLElement)) throw new Error("Missing actual listing card");
    await within(card).findByText("0 likes");
  }
}
function card(row: Listing) {
  const link = screen.getByRole("link", { name: row.title });
  const result = link.closest("div.rounded-xl");
  expect(result).not.toBeNull();
  if (!(result instanceof HTMLElement)) throw new Error("Missing actual listing card");
  return result;
}
function expectBadge(row: Listing, label: "Expired" | "Expiring soon" | null) {
  const scope = within(card(row));
  if (label) {
    expect(scope.getByText(label)).toHaveClass("border-warning", "text-warning");
    expect(
      scope.queryByText(label === "Expired" ? "Expiring soon" : "Expired"),
    ).not.toBeInTheDocument();
  } else {
    expect(scope.queryByText("Expired")).not.toBeInTheDocument();
    expect(scope.queryByText("Expiring soon")).not.toBeInTheDocument();
  }
  expect(scope.getByText(row.status.replace("_", " "))).toBeInTheDocument();
  expect(scope.getByRole("link", { name: row.title })).toHaveAttribute(
    "href",
    `/listing/${row.id}`,
  );
  expect(scope.getByRole("link", { name: "Edit listing" })).toHaveAttribute(
    "href",
    `/listing/${row.id}/edit`,
  );
  expect(scope.getByRole("button", { name: "Renew" })).toBeEnabled();
}
function trace(table: string) {
  const matching = state.traces.filter((entry) => entry.table === table);
  expect(matching).toHaveLength(1);
  expect(matching[0].settlements).toBe(1);
  return matching[0].steps;
}

beforeEach(() => {
  // Only Date is replaced. setTimeout/setInterval and RTL's normal deadlines
  // remain real; no fake timer advancement or timeout increase is needed.
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(now);
  state.rows = [];
  state.traces = [];
  state.from.mockReset().mockImplementation(read);
  for (const spy of forbidden) spy.mockClear();
  state.success.mockReset();
  state.error.mockReset();
});
afterEach(() => {
  cleanup();
  try {
    for (const spy of forbidden) expect(spy).not.toHaveBeenCalled();
    expect(state.success).not.toHaveBeenCalled();
    expect(state.error).not.toHaveBeenCalled();
  } finally {
    vi.useRealTimers();
    vi.restoreAllMocks();
  }
});

type ExpiryCase = {
  label: string;
  expiresAt: string | null | undefined;
  clock: number;
  expected: ListingExpiryState;
};
const helperCases: ExpiryCase[] = [
  { label: "one millisecond in the past", expiresAt: iso(-1), clock: now, expected: "expired" },
  { label: "the exact current instant", expiresAt: iso(0), clock: now, expected: "expired" },
  { label: "one millisecond ahead", expiresAt: iso(1), clock: now, expected: "expiring-soon" },
  {
    label: "one millisecond below seven days",
    expiresAt: iso(week - 1),
    clock: now,
    expected: "expiring-soon",
  },
  { label: "exactly seven days ahead", expiresAt: iso(week), clock: now, expected: "future" },
  {
    label: "one millisecond above seven days",
    expiresAt: iso(week + 1),
    clock: now,
    expected: "future",
  },
  { label: "null expiry", expiresAt: null, clock: now, expected: "unknown" },
  { label: "undefined expiry", expiresAt: undefined, clock: now, expected: "unknown" },
  { label: "empty expiry", expiresAt: "", clock: now, expected: "unknown" },
  { label: "malformed expiry", expiresAt: "not-a-timestamp", clock: now, expected: "unknown" },
  { label: "whitespace-only expiry", expiresAt: "   ", clock: now, expected: "unknown" },
  { label: "NaN clock", expiresAt: iso(1), clock: NaN, expected: "unknown" },
  { label: "positive infinite clock", expiresAt: iso(1), clock: Infinity, expected: "unknown" },
  { label: "negative infinite clock", expiresAt: iso(1), clock: -Infinity, expected: "unknown" },
  {
    label: "the millisecond before leap day",
    expiresAt: "2024-02-29T00:00:00.000Z",
    clock: Date.parse("2024-02-28T23:59:59.999Z"),
    expected: "expiring-soon",
  },
  {
    label: "the exact leap-day instant",
    expiresAt: "2024-02-29T00:00:00.000Z",
    clock: Date.parse("2024-02-29T00:00:00.000Z"),
    expected: "expired",
  },
  {
    label: "equivalent explicit +08 instant",
    expiresAt: "2026-10-18T08:00:00+08:00",
    clock: now,
    expected: "expired",
  },
  {
    label: "a valid zero epoch and clock",
    expiresAt: "1970-01-01T00:00:00.000Z",
    clock: 0,
    expected: "expired",
  },
  {
    label: "a valid negative clock",
    expiresAt: "1970-01-01T00:00:00.000Z",
    clock: -1,
    expected: "expiring-soon",
  },
];

// Pure presentation arithmetic and the actual page render are exercised with
// synthetic read-only rows. This is not a timer-driven rollover, server status
// transition, renewal, publication/authorization, role, browser/native or live
// acceptance gate. Recorded SDK vectors do not execute SQL or prove RLS.
describe("listing expiry presentation helper", () => {
  it.each(helperCases)("classifies $label as $expected", ({ expiresAt, clock, expected }) => {
    expect(getListingExpiryState(expiresAt, clock)).toBe(expected);
    expect(state.from).not.toHaveBeenCalled();
  });
});

describe("actual dashboard listing expiry badges", () => {
  it.each([
    {
      label: "the original 6 October past-date reproduction",
      expiry: "2026-10-06T00:00:00.000Z",
      badge: "Expired",
    },
    {
      label: "the original 17 October past-date reproduction",
      expiry: "2026-10-17T00:00:00.000Z",
      badge: "Expired",
    },
    { label: "one millisecond past", expiry: iso(-1), badge: "Expired" },
    { label: "exactly now", expiry: iso(0), badge: "Expired" },
    { label: "one millisecond ahead", expiry: iso(1), badge: "Expiring soon" },
    { label: "strictly below seven days", expiry: iso(week - 1), badge: "Expiring soon" },
    { label: "exactly seven days", expiry: iso(week), badge: null },
    { label: "above seven days", expiry: iso(week + 1), badge: null },
    { label: "a distant future date", expiry: iso(30 * day), badge: null },
    { label: "null expiry", expiry: null, badge: null },
    { label: "undefined expiry", expiry: undefined, badge: null },
    { label: "empty expiry", expiry: "", badge: null },
    { label: "malformed expiry", expiry: "not-a-timestamp", badge: null },
  ] as const)("renders only the correct active-row badge for $label", async ({ expiry, badge }) => {
    const row = listing(expiry);
    await show([row]);
    expectBadge(row, badge);
  });

  it.each(["draft", "pending_payment", "expired", "hidden", "sold", "pending_sale"])(
    "retains %s status and controls without adding an active-only expiry badge",
    async (status) => {
      const row = listing("2026-10-06T00:00:00.000Z", status);
      await show([row]);
      expectBadge(row, null);
    },
  );

  it("keeps expiry badges row-local and preserves the observed account-bound read vectors without writes", async () => {
    const rows = [
      listing(iso(-1), "active", "past"),
      listing(iso(1), "active", "soon"),
      listing(iso(week), "active", "future"),
      listing(null, "active", "unknown"),
    ];
    await show(rows);
    expectBadge(rows[0], "Expired");
    expectBadge(rows[1], "Expiring soon");
    expectBadge(rows[2], null);
    expectBadge(rows[3], null);
    expect(trace("listings")).toEqual([
      {
        method: "select",
        args: [
          "id,title,price_php,status,plan,boost_until,view_count,published_at,created_at,expires_at,category_slug,listing_media(url,type)",
        ],
      },
      { method: "eq", args: ["user_id", state.user.id] },
      { method: "order", args: ["created_at", { ascending: false }] },
    ]);
    expect(trace("pricing_settings")).toEqual([{ method: "select", args: ["key,value"] }]);
    expect(trace("businesses")).toEqual([
      { method: "select", args: ["id,name,type_slug,status"] },
      { method: "eq", args: ["owner_id", state.user.id] },
      { method: "in", args: ["status", ["active", "pending", "hidden"]] },
      { method: "limit", args: [5] },
    ]);
    const ids = rows.map((row) => row.id);
    for (const table of ["listing_likes", "favorites", "messages"]) {
      expect(trace(table)).toEqual([
        { method: "select", args: ["listing_id"] },
        { method: "in", args: ["listing_id", ids] },
      ]);
    }
    expect(trace("listing_views")).toEqual([
      { method: "select", args: ["listing_id,created_at"] },
      { method: "in", args: ["listing_id", ids] },
      { method: "gte", args: ["created_at", new Date(now - 60 * day).toISOString()] },
    ]);
    expect(state.traces).toHaveLength(7);
  });
});
