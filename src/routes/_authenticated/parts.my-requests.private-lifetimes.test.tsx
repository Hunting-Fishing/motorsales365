import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import {
  onlineManager,
  QueryClient,
  QueryClientProvider,
  type QueryKey,
} from "@tanstack/react-query";
import { Route } from "./parts.my-requests";

type Request = { signal: AbortSignal };
type Registration = {
  type: string;
  filter: Record<string, string>;
  callback: (payload?: unknown) => unknown;
};
type Channel = {
  topic: string;
  registrations: Registration[];
  on: (type: string, filter: Record<string, string>, callback: Registration["callback"]) => Channel;
  subscribe: () => Channel;
};
const state = vi.hoisted(() => ({
  accountId: "" as string | null,
  loading: false,
  load: vi.fn<(request: Request) => Promise<unknown>>(),
  navigate: vi.fn(),
  channels: [] as Channel[],
  remove: vi.fn<(channel: Channel) => Promise<unknown>>(),
  onRegistration: null as ((channel: Channel) => void) | null,
  onSubscribe: null as ((channel: Channel) => void) | null,
}));
vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => ({
    user: state.accountId === null ? null : { id: state.accountId },
    loading: state.loading,
  }),
}));
vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock("@/lib/network-stock.functions", () => ({ listMyNetworkInquiries: state.load }));
vi.mock("@/components/site-layout", () => ({
  SiteLayout: ({ children }: React.PropsWithChildren) => <main>{children}</main>,
}));
vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: Record<string, unknown>) => ({ options }),
  Link: ({
    to,
    params,
    onClick,
    onAuxClick,
    children,
    ...props
  }: React.PropsWithChildren<
    React.AnchorHTMLAttributes<HTMLAnchorElement> & { to: string; params?: { slug: string } }
  >) => {
    const href = to.replace("$slug", params?.slug ?? "");
    const navigate = (event: React.MouseEvent<HTMLAnchorElement>, guard: typeof onClick) => {
      guard?.(event);
      if (!event.defaultPrevented) {
        event.preventDefault();
        state.navigate(href);
      }
    };
    return (
      <a
        {...props}
        href={href}
        onClick={(event) => navigate(event, onClick)}
        onAuxClick={(event) => navigate(event, onAuxClick)}
      >
        {children}
      </a>
    );
  },
}));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    channel: (topic: string) => {
      const channel: Channel = {
        topic,
        registrations: [],
        on: (type, filter, callback) => {
          channel.registrations.push({ type, filter, callback });
          state.onRegistration?.(channel);
          return channel;
        },
        subscribe: () => {
          state.onSubscribe?.(channel);
          return channel;
        },
      };
      state.channels.push(channel);
      return channel;
    },
    removeChannel: (channel: Channel) => state.remove(channel),
  },
}));

type Inquiry = {
  id: string;
  part_name: string;
  sku?: string | null;
  quantity: string | number;
  created_at: string;
  status?: string | null;
  businesses?: {
    slug: string;
    name: string;
    city?: string | null;
    province?: string | null;
  } | null;
  reserved_quantity?: string | number | null;
  reserved_until?: string | null;
  fulfilled_price?: string | number | null;
  fulfilled_quantity?: string | number | null;
  fulfilled_eta?: string | null;
  fulfilled_message?: string | null;
  response_note?: string | null;
  responded_at?: string | null;
};
const accountA = "my-requests-account-a";
const accountB = "my-requests-account-b";
const partA = "PRIVATE synthetic filter A";
const partB = "PRIVATE synthetic filter B";
const errorMessage = "Your part requests could not be loaded.";
const clients: QueryClient[] = [];
const Page = Route.options.component as React.ComponentType;

function inquiry(overrides: Partial<Inquiry> = {}): Inquiry {
  return {
    id: "synthetic-inquiry-a",
    part_name: partA,
    sku: "SYN-001",
    quantity: "2.5",
    created_at: "2026-10-17T08:00:00.000Z",
    status: "accepted",
    businesses: {
      slug: "synthetic-shop-a",
      name: "Synthetic shop A",
      city: "Synthetic city",
      province: "Synthetic province",
    },
    ...overrides,
  };
}
function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}
function newClient() {
  const client = new QueryClient({
    defaultOptions: {
      queries: { staleTime: Infinity, gcTime: Infinity, retry: 3 },
      mutations: { retry: false },
    },
  });
  clients.push(client);
  return client;
}
function show(client = newClient(), strict = false) {
  const view = () => (
    <QueryClientProvider client={client}>
      <Page />
    </QueryClientProvider>
  );
  return { ...render(view(), { reactStrictMode: strict }), view, client };
}
function currentQuery(client: QueryClient, account = state.accountId) {
  const queries = client
    .getQueryCache()
    .getAll()
    .filter(
      (query) =>
        query.queryKey[0] === "my-network-inquiries" &&
        query.queryKey[1] === account &&
        query.getObserversCount() > 0,
    );
  expect(queries).toHaveLength(1);
  return queries[0]!;
}
async function ready(name = partA) {
  return screen.findByText(name);
}
async function settle(work: () => void) {
  await act(async () => {
    work();
    await Promise.resolve();
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}
function capture(element: HTMLElement, property: "onClick" | "onAuxClick" = "onClick") {
  const key = Object.getOwnPropertyNames(element).find((name) => name.startsWith("__reactProps$"));
  const props: unknown = key ? Reflect.get(element, key) : undefined;
  if (!props || typeof props !== "object") throw new Error("Missing synthetic React props");
  const callback: unknown = Reflect.get(props, property);
  if (typeof callback !== "function") throw new Error(`Missing synthetic ${property}`);
  return callback as (event: React.MouseEvent<HTMLAnchorElement>) => unknown;
}
function event() {
  const value = {
    defaultPrevented: false,
    preventDefault: vi.fn(() => {
      value.defaultPrevented = true;
    }),
    stopPropagation: vi.fn(),
  };
  return value;
}
function invoke(callback: ReturnType<typeof capture>) {
  const click = event();
  act(() => {
    void callback(click as unknown as React.MouseEvent<HTMLAnchorElement>);
  });
  return click;
}
function businessLinks() {
  const link = screen.getByRole("link", { name: "Synthetic shop A" });
  return [capture(link), capture(link, "onAuxClick")];
}
function assertBlocked(callbacks: ReturnType<typeof capture>[]) {
  for (const callback of callbacks) {
    const click = invoke(callback);
    expect(click.preventDefault).toHaveBeenCalled();
    expect(click.stopPropagation).toHaveBeenCalled();
  }
}
function realtime(channel = state.channels.at(-1)) {
  if (!channel || channel.registrations.length !== 1)
    throw new Error("Expected one synthetic inquiry channel registration");
  return channel.registrations[0].callback;
}
function assertMasked() {
  expect(screen.queryByText(partA)).not.toBeInTheDocument();
  expect(screen.queryByText(partB)).not.toBeInTheDocument();
  expect(screen.queryByRole("link", { name: "Synthetic shop A" })).not.toBeInTheDocument();
  expect(screen.queryByText("No requests yet")).not.toBeInTheDocument();
}
async function invalidate(client: QueryClient, key: QueryKey) {
  await act(async () => {
    await client.invalidateQueries({ queryKey: key, exact: true, refetchType: "none" });
  });
}

beforeEach(() => {
  state.accountId = accountA;
  state.loading = false;
  state.load.mockReset().mockResolvedValue([inquiry()]);
  state.navigate.mockReset();
  state.channels.splice(0);
  state.remove.mockReset().mockResolvedValue("ok");
  state.onRegistration = null;
  state.onSubscribe = null;
  onlineManager.setOnline(true);
});
afterEach(() => {
  cleanup();
  clients.splice(0).forEach((client) => client.clear());
  onlineManager.setOnline(true);
  vi.restoreAllMocks();
});

// Real route, React and QueryClient. Auth, server transport, realtime channels
// and router navigation are synthetic: no live request/customer/API action,
// database ownership, cancellation guarantee or reliable delivery is proved.
describe("My Requests private lifetimes", () => {
  it.each([
    ["signed out", null, false],
    ["loading", accountA, true],
    ["blank id", "", false],
    ["whitespace id", "  ", false],
  ] as const)(
    "keeps private requests, reads and channels absent while %s",
    (_label, accountId, loading) => {
      state.accountId = accountId;
      state.loading = loading;
      show();
      assertMasked();
      expect(state.load).not.toHaveBeenCalled();
      expect(state.channels).toHaveLength(0);
      if (!loading) expect(screen.getByText("Sign in to view your part requests.")).toBeVisible();
      expect(screen.getByRole("link", { name: "Search network stock" })).toHaveAttribute(
        "href",
        "/parts/network",
      );
    },
  );

  it("uses an account-and-reader key, consumed no-data signal and zero-retention fresh-read options", async () => {
    const view = show();
    await ready();
    const query = currentQuery(view.client);
    expect(query.queryKey).toHaveLength(3);
    expect(query.queryKey.slice(0, 2)).toEqual(["my-network-inquiries", accountA]);
    expect(typeof query.queryKey[2]).toBe("string");
    expect(query.queryKey[2]).not.toBe("");
    expect(state.load).toHaveBeenCalledTimes(1);
    expect(state.load.mock.calls[0][0]).toEqual({ signal: expect.any(AbortSignal) });
    expect(query.options).toMatchObject({
      staleTime: 0,
      gcTime: 0,
      retry: false,
      refetchOnMount: "always",
      structuralSharing: false,
    });
    expect(Reflect.get(query.options, "placeholderData")).toBeUndefined();
    view.unmount();
    await waitFor(() => expect(view.client.getQueryCache().getAll()).toHaveLength(0));
  });

  it.each(["pending", "accepted", "rejected", "fulfilled", "closed"] as const)(
    "retains the existing %s status and row details",
    async (status) => {
      state.load.mockResolvedValue([inquiry({ status })]);
      show();
      await ready();
      expect(screen.getByText(status[0].toUpperCase() + status.slice(1))).toBeVisible();
      expect(screen.getByText("SKU SYN-001")).toBeVisible();
      expect(screen.getByText(/Qty 2.5 · Requested/)).toBeVisible();
      expect(screen.getByText("Synthetic city, Synthetic province")).toBeVisible();
      expect(screen.getByRole("link", { name: "Synthetic shop A" })).toHaveAttribute(
        "href",
        "/b/synthetic-shop-a",
      );
    },
  );

  it("retains reservation, fulfillment, response and numeric/date rendering for a fresh request", async () => {
    const reservedUntil = "2099-10-20T08:00:00.000Z";
    const eta = "2099-10-21T09:30:00.000Z";
    const respondedAt = "2026-10-18T07:00:00.000Z";
    state.load.mockResolvedValue([
      inquiry({
        reserved_quantity: "1.5",
        reserved_until: reservedUntil,
        fulfilled_price: "1234.5",
        fulfilled_quantity: "2.5",
        fulfilled_eta: eta,
        fulfilled_message: "Synthetic fulfillment detail",
        response_note: "Synthetic shop reply",
        responded_at: respondedAt,
      }),
    ]);
    show();
    await ready();
    expect(screen.getByText("Stock reserved for you")).toBeVisible();
    expect(screen.getByText("1.5")).toBeVisible();
    expect(screen.getByText(new Date(reservedUntil).toLocaleString())).toBeVisible();
    expect(screen.getByText("Fulfillment update")).toBeVisible();
    expect(screen.getByText(`₱${Number("1234.5").toLocaleString()}`)).toBeVisible();
    expect(screen.getByText("2.5")).toBeVisible();
    expect(screen.getByText(new Date(eta).toLocaleString())).toBeVisible();
    expect(screen.getByText("Synthetic fulfillment detail")).toBeVisible();
    expect(screen.getByText("Shop reply")).toBeVisible();
    expect(screen.getByText("Synthetic shop reply")).toBeVisible();
    expect(screen.getByText(`Updated ${new Date(respondedAt).toLocaleString()}`)).toBeVisible();
  });

  it("keeps nullish optional fields and the existing default Pending status usable", async () => {
    state.load.mockResolvedValue([
      inquiry({
        status: null,
        sku: null,
        businesses: null,
        fulfilled_message: null,
        response_note: undefined,
      }),
    ]);
    show();
    await ready();
    expect(screen.getByText("Pending")).toBeVisible();
    expect(screen.queryByRole("link", { name: "Synthetic shop A" })).not.toBeInTheDocument();
    expect(screen.queryByText("SKU SYN-001")).not.toBeInTheDocument();
    expect(screen.queryByText(errorMessage)).not.toBeInTheDocument();
  });

  it("does not add numeric or date business bounds to the existing display DTO", async () => {
    state.load.mockResolvedValue([
      inquiry({ quantity: "-2.5", created_at: "not-a-date", status: "custom-status" }),
    ]);
    show();
    await ready();
    expect(screen.getByText(/Qty -2.5 · Requested Invalid Date/)).toBeVisible();
    expect(screen.queryByText(errorMessage)).not.toBeInTheDocument();
  });

  it("permits fresh business click and auxiliary navigation while preserving public network navigation", async () => {
    show();
    await ready();
    for (const callback of businessLinks()) invoke(callback);
    expect(state.navigate.mock.calls).toEqual([["/b/synthetic-shop-a"], ["/b/synthetic-shop-a"]]);
    fireEvent.click(screen.getByRole("link", { name: "Search network stock" }));
    expect(state.navigate).toHaveBeenLastCalledWith("/parts/network");
  });

  it("shows the empty state and Browse link only for a verified fresh empty list", async () => {
    const pending = deferred<unknown>();
    state.load.mockReturnValueOnce(pending.promise);
    show();
    assertMasked();
    expect(screen.getByText("Loading…")).toBeVisible();
    await settle(() => pending.resolve([]));
    expect(await screen.findByText("No requests yet")).toBeVisible();
    fireEvent.click(screen.getByRole("link", { name: "Browse network stock" }));
    expect(state.navigate).toHaveBeenCalledExactlyOnceWith("/parts/network");
  });

  it.each([
    ["null list", null],
    ["undefined list", undefined],
    ["object list", {}],
    ["string list", "[]"],
    ["null row", [null]],
    ["array row", [[]]],
    ["blank id", [inquiry({ id: "" })]],
    ["whitespace id", [inquiry({ id: " \n " })]],
    ["nonstring part name", [{ ...inquiry(), part_name: 3 }]],
    ["array business", [{ ...inquiry(), businesses: [] }]],
    ["blank business slug", [inquiry({ businesses: { slug: " ", name: "Synthetic shop" } })]],
    [
      "nonstring business name",
      [{ ...inquiry(), businesses: { slug: "synthetic-shop", name: false } }],
    ],
    [
      "nonstring city",
      [{ ...inquiry(), businesses: { slug: "synthetic-shop", name: "Synthetic shop", city: 7 } }],
    ],
    ["nonstring SKU", [{ ...inquiry(), sku: 7 }]],
    ["nonstring status", [{ ...inquiry(), status: 7 }]],
    ["nonstring fulfillment message", [{ ...inquiry(), fulfilled_message: {} }]],
    ["nonstring reply", [{ ...inquiry(), response_note: false }]],
  ])(
    "rejects %s as a generic retryable read error, never as an empty or private row",
    async (_label, response) => {
      state.load.mockResolvedValue(response);
      show();
      expect(await screen.findByText(errorMessage)).toBeVisible();
      assertMasked();
      expect(screen.getByRole("button", { name: "Retry" })).toBeEnabled();
      expect(state.load).toHaveBeenCalledTimes(1);
    },
  );

  it("uses generic current read errors and permits an explicit fresh Retry without transport details", async () => {
    state.load.mockRejectedValueOnce(new Error("PRIVATE request transport error"));
    show();
    expect(await screen.findByText(errorMessage)).toBeVisible();
    assertMasked();
    expect(screen.queryByText("PRIVATE request transport error")).not.toBeInTheDocument();
    expect(state.load).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    await ready();
    expect(state.load).toHaveBeenCalledTimes(2);
    expect(screen.queryByText(errorMessage)).not.toBeInTheDocument();
  });

  it("ignores inherited prefix caches and masks a current-key cache write while its fresh read is pending", async () => {
    const pending = deferred<unknown>();
    state.load.mockReturnValueOnce(pending.promise);
    const client = newClient();
    client.setQueryData(["my-network-inquiries"], [inquiry({ part_name: "UNSCOPED private row" })]);
    client.setQueryData(
      ["my-network-inquiries", accountA],
      [inquiry({ part_name: "PREFIX private row" })],
    );
    show(client);
    act(() => {
      client.setQueryData(currentQuery(client).queryKey, [
        inquiry({ part_name: "CACHED private row" }),
      ]);
    });
    expect(
      screen.queryByText(/UNSCOPED private row|PREFIX private row|CACHED private row/),
    ).not.toBeInTheDocument();
    assertMasked();
    expect(screen.getByText("Loading…")).toBeVisible();
    await settle(() => pending.resolve([inquiry()]));
    await ready();
    expect(
      screen.queryByText(/UNSCOPED private row|PREFIX private row|CACHED private row/),
    ).not.toBeInTheDocument();
  });

  it("masks rows during refetch and synchronously fences captured business click and auxiliary handlers", async () => {
    const view = show();
    await ready();
    const callbacks = businessLinks();
    const pending = deferred<unknown>();
    state.load.mockReturnValueOnce(pending.promise);
    act(() => {
      void view.client.refetchQueries(
        { queryKey: currentQuery(view.client).queryKey, exact: true },
        { cancelRefetch: false },
      );
    });
    assertMasked();
    expect(screen.getByText("Loading…")).toBeVisible();
    assertBlocked(callbacks);
    expect(state.navigate).not.toHaveBeenCalled();
    await settle(() => pending.resolve([inquiry({ part_name: partB })]));
    await ready(partB);
    expect(state.channels).toHaveLength(1);
    expect(state.remove).not.toHaveBeenCalled();
    for (const callback of businessLinks()) invoke(callback);
    expect(state.navigate).toHaveBeenCalledTimes(2);
  });

  it("masks idle invalidation and single-flights only a current explicit Refresh", async () => {
    const view = show();
    await ready();
    const callbacks = businessLinks();
    const key = currentQuery(view.client).queryKey;
    await invalidate(view.client, key);
    assertMasked();
    expect(screen.getByText("Refresh your part requests to continue.")).toBeVisible();
    expect(state.load).toHaveBeenCalledTimes(1);
    assertBlocked(callbacks);
    const refresh = capture(screen.getByRole("button", { name: "Refresh" }));
    const pending = deferred<unknown>();
    state.load.mockReturnValueOnce(pending.promise);
    act(() => {
      void refresh(event() as unknown as React.MouseEvent<HTMLAnchorElement>);
      void refresh(event() as unknown as React.MouseEvent<HTMLAnchorElement>);
    });
    await waitFor(() => expect(state.load).toHaveBeenCalledTimes(2));
    assertMasked();
    await settle(() => pending.resolve([inquiry()]));
    await ready();
    invoke(refresh);
    expect(state.load).toHaveBeenCalledTimes(2);
  });

  it("retires old business callbacks on an identical-data exact QueryState replacement while fresh replacements remain usable", async () => {
    const view = show();
    await ready();
    const callbacks = businessLinks();
    const query = currentQuery(view.client);
    const data = query.state.data;
    act(() => {
      view.client.setQueryData(query.queryKey, data);
    });
    assertBlocked(callbacks);
    expect(state.navigate).not.toHaveBeenCalled();
    await ready();
    for (const callback of businessLinks()) invoke(callback);
    expect(state.navigate).toHaveBeenCalledTimes(2);
  });

  it("does not let a captured Retry refetch after its exact error state was replaced", async () => {
    state.load.mockRejectedValueOnce(new Error("PRIVATE current error"));
    const view = show();
    await screen.findByText(errorMessage);
    const retry = capture(screen.getByRole("button", { name: "Retry" }));
    const key = currentQuery(view.client).queryKey;
    act(() => {
      view.client.setQueryData(key, [inquiry()]);
      void retry(event() as unknown as React.MouseEvent<HTMLAnchorElement>);
    });
    expect(state.load).toHaveBeenCalledTimes(1);
    await ready();
  });

  it("does not dispatch a fresh read or show a false empty state while the query is paused offline", async () => {
    onlineManager.setOnline(false);
    show();
    assertMasked();
    expect(screen.getByText("Loading…")).toBeVisible();
    expect(state.load).not.toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: "Retry" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Refresh" })).not.toBeInTheDocument();
    act(() => {
      onlineManager.setOnline(true);
    });
    await ready();
    expect(state.load).toHaveBeenCalledTimes(1);
  });

  it.each(["loading", "signout", "remount"] as const)(
    "requires a separate fresh read after %s even when an old pending transport ignores AbortSignal",
    async (transition) => {
      const old = deferred<unknown>();
      const fresh = deferred<unknown>();
      state.load.mockReturnValueOnce(old.promise).mockReturnValueOnce(fresh.promise);
      const view = show();
      const oldKey = currentQuery(view.client).queryKey;
      const oldSignal = state.load.mock.calls[0][0].signal;
      if (transition === "remount") view.unmount();
      else {
        if (transition === "loading") state.loading = true;
        else state.accountId = null;
        view.rerender(view.view());
        assertMasked();
      }
      expect(oldSignal.aborted).toBe(true);
      state.loading = false;
      state.accountId = accountA;
      if (transition === "remount") show(view.client);
      else view.rerender(view.view());
      await waitFor(() => expect(state.load).toHaveBeenCalledTimes(2));
      const freshKey = currentQuery(view.client).queryKey;
      expect(freshKey).not.toEqual(oldKey);
      await settle(() => old.resolve([inquiry({ part_name: "OLD private result" })]));
      expect(screen.queryByText("OLD private result")).not.toBeInTheDocument();
      assertMasked();
      await settle(() => fresh.resolve([inquiry({ part_name: partB })]));
      await ready(partB);
      expect(screen.queryByText("OLD private result")).not.toBeInTheDocument();
    },
  );

  it("does not adopt old pending A or B results after an observed account A-B-A cycle", async () => {
    const oldA = deferred<unknown>();
    const oldB = deferred<unknown>();
    const freshA = deferred<unknown>();
    state.load
      .mockReturnValueOnce(oldA.promise)
      .mockReturnValueOnce(oldB.promise)
      .mockReturnValueOnce(freshA.promise);
    const view = show();
    const oldAKey = currentQuery(view.client).queryKey;
    state.accountId = accountB;
    view.rerender(view.view());
    state.accountId = accountA;
    view.rerender(view.view());
    expect(state.load).toHaveBeenCalledTimes(3);
    expect(currentQuery(view.client).queryKey).not.toEqual(oldAKey);
    expect(state.load.mock.calls[0][0].signal.aborted).toBe(true);
    expect(state.load.mock.calls[1][0].signal.aborted).toBe(true);
    await settle(() => {
      oldA.resolve([inquiry({ part_name: "OLD A row" })]);
      oldB.resolve([inquiry({ part_name: "OLD B row" })]);
    });
    assertMasked();
    expect(screen.queryByText(/OLD A row|OLD B row/)).not.toBeInTheDocument();
    await settle(() => freshA.resolve([inquiry()]));
    await ready();
    expect(screen.queryByText(/OLD A row|OLD B row/)).not.toBeInTheDocument();
  });

  it("retires old A and B business navigation after observed account A-B-A without disabling fresh A links", async () => {
    const view = show();
    await ready();
    const oldA = businessLinks();
    state.accountId = accountB;
    view.rerender(view.view());
    await ready();
    const oldB = businessLinks();
    state.accountId = accountA;
    view.rerender(view.view());
    await ready();
    assertBlocked([...oldA, ...oldB]);
    expect(state.navigate).not.toHaveBeenCalled();
    for (const callback of businessLinks()) invoke(callback);
    expect(state.navigate).toHaveBeenCalledTimes(2);
  });

  it("ignores an old pending rejection after the current account has a fresh successful read", async () => {
    const old = deferred<unknown>();
    state.load.mockReturnValueOnce(old.promise);
    const view = show();
    state.accountId = accountB;
    view.rerender(view.view());
    await ready();
    state.accountId = accountA;
    view.rerender(view.view());
    await ready();
    await settle(() => old.reject(new Error("PRIVATE retired read failure")));
    expect(screen.queryByText(errorMessage)).not.toBeInTheDocument();
    expect(screen.queryByText("PRIVATE retired read failure")).not.toBeInTheDocument();
    await ready();
  });

  it.each(["account", "loading", "signout", "unmount"] as const)(
    "does not let a captured error Retry dispatch after committed %s retirement",
    async (transition) => {
      state.load.mockRejectedValueOnce(new Error("PRIVATE old error"));
      const view = show();
      await screen.findByText(errorMessage);
      const retry = capture(screen.getByRole("button", { name: "Retry" }));
      if (transition === "unmount") view.unmount();
      else {
        if (transition === "account") state.accountId = accountB;
        if (transition === "loading") state.loading = true;
        if (transition === "signout") state.accountId = null;
        view.rerender(view.view());
        if (transition === "account") await ready();
      }
      const before = state.load.mock.calls.length;
      invoke(retry);
      expect(state.load).toHaveBeenCalledTimes(before);
    },
  );

  it.each(["loading", "signout", "unmount"] as const)(
    "blocks both captured business navigation handlers after committed %s retirement",
    async (transition) => {
      const view = show();
      await ready();
      const callbacks = businessLinks();
      if (transition === "unmount") view.unmount();
      else {
        if (transition === "loading") state.loading = true;
        else state.accountId = null;
        view.rerender(view.view());
      }
      assertBlocked(callbacks);
      expect(state.navigate).not.toHaveBeenCalled();
    },
  );

  it.each([
    ["null", null],
    ["malformed business", [{ ...inquiry(), businesses: [] }]],
  ])(
    "masks a %s current-key cache replacement rather than rendering private or healthy-empty content",
    async (_label, value) => {
      const view = show();
      await ready();
      const callbacks = businessLinks();
      act(() => {
        view.client.setQueryData(currentQuery(view.client).queryKey, value);
      });
      expect(await screen.findByText(errorMessage)).toBeVisible();
      assertMasked();
      assertBlocked(callbacks);
    },
  );

  it("registers only the existing requester-scoped realtime vector with a unique reader topic", async () => {
    const view = show();
    await ready();
    expect(state.channels).toHaveLength(1);
    const channel = state.channels[0];
    expect(channel.topic).toMatch(new RegExp(`^my-inq-${accountA}-.+-1$`));
    expect(channel.registrations).toHaveLength(1);
    expect(channel.registrations[0]).toMatchObject({
      type: "postgres_changes",
      filter: {
        event: "*",
        schema: "public",
        table: "network_part_inquiries",
        filter: `requester_user_id=eq.${accountA}`,
      },
    });
    view.unmount();
    expect(state.remove).toHaveBeenCalledExactlyOnceWith(channel);
  });

  it("never reads a current realtime payload and invalidates only its exact reader without cancelling", async () => {
    const view = show();
    await ready();
    const key = currentQuery(view.client).queryKey;
    const invalidation = vi.spyOn(view.client, "invalidateQueries");
    const getter = vi.fn(() => {
      throw new Error("Payload must not be read");
    });
    const payload = Object.defineProperty({}, "new", { get: getter });
    act(() => {
      void realtime()(payload);
    });
    await waitFor(() => expect(state.load).toHaveBeenCalledTimes(2));
    await ready();
    expect(getter).not.toHaveBeenCalled();
    expect(invalidation).toHaveBeenCalledExactlyOnceWith(
      { queryKey: key, exact: true },
      { cancelRefetch: false },
    );
    expect(state.channels).toHaveLength(1);
  });

  it("coalesces many initial-pending events into one verified follow-up without cancelling the original read", async () => {
    const initial = deferred<unknown>();
    const followup = deferred<unknown>();
    state.load.mockReturnValueOnce(initial.promise).mockReturnValueOnce(followup.promise);
    const view = show();
    const invalidation = vi.spyOn(view.client, "invalidateQueries");
    const callback = realtime();
    const getter = vi.fn(() => {
      throw new Error("Pending payload must not be read");
    });
    const payload = Object.defineProperty({}, "new", { get: getter });
    act(() => {
      void callback(payload);
      void callback(payload);
      void callback(payload);
    });
    expect(state.load).toHaveBeenCalledTimes(1);
    expect(state.load.mock.calls[0][0].signal.aborted).toBe(false);
    expect(invalidation).not.toHaveBeenCalled();
    expect(getter).not.toHaveBeenCalled();
    assertMasked();
    await settle(() => initial.resolve([inquiry({ part_name: "Earlier verified snapshot" })]));
    await waitFor(() => expect(state.load).toHaveBeenCalledTimes(2));
    expect(state.load.mock.calls[0][0].signal.aborted).toBe(false);
    expect(invalidation).toHaveBeenCalledTimes(1);
    assertMasked();
    await settle(() => followup.resolve([inquiry()]));
    await ready();
    await settle(() => {});
    expect(state.load).toHaveBeenCalledTimes(2);
    expect(state.channels).toHaveLength(1);
  });

  it("coalesces events during a manual refetch into one later read while preserving the same channel", async () => {
    const view = show();
    await ready();
    const manual = deferred<unknown>();
    const followup = deferred<unknown>();
    state.load.mockReturnValueOnce(manual.promise).mockReturnValueOnce(followup.promise);
    const key = currentQuery(view.client).queryKey;
    const invalidation = vi.spyOn(view.client, "invalidateQueries");
    const callback = realtime();
    const channel = state.channels[0];
    act(() => {
      void view.client.refetchQueries({ queryKey: key, exact: true }, { cancelRefetch: false });
    });
    expect(state.load).toHaveBeenCalledTimes(2);
    act(() => {
      void callback();
      void callback();
      void callback();
    });
    expect(state.load).toHaveBeenCalledTimes(2);
    expect(state.load.mock.calls[1][0].signal.aborted).toBe(false);
    expect(invalidation).not.toHaveBeenCalled();
    assertMasked();
    await settle(() => manual.resolve([inquiry({ part_name: "Manual snapshot before event" })]));
    await waitFor(() => expect(state.load).toHaveBeenCalledTimes(3));
    expect(invalidation).toHaveBeenCalledExactlyOnceWith(
      { queryKey: key, exact: true },
      { cancelRefetch: false },
    );
    await settle(() => followup.resolve([inquiry({ part_name: partB })]));
    await ready(partB);
    expect(state.channels).toEqual([channel]);
    expect(state.remove).not.toHaveBeenCalled();
    expect(state.load).toHaveBeenCalledTimes(3);
  });

  it("schedules one additional read for later events during an event-driven follow-up without overlapping requests", async () => {
    const view = show();
    await ready();
    const first = deferred<unknown>();
    const second = deferred<unknown>();
    state.load.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
    const callback = realtime();
    act(() => {
      void callback();
    });
    await waitFor(() => expect(state.load).toHaveBeenCalledTimes(2));
    act(() => {
      void callback();
      void callback();
    });
    expect(state.load).toHaveBeenCalledTimes(2);
    expect(state.load.mock.calls[1][0].signal.aborted).toBe(false);
    await settle(() => first.resolve([inquiry({ part_name: "Earlier event snapshot" })]));
    await waitFor(() => expect(state.load).toHaveBeenCalledTimes(3));
    expect(state.load.mock.calls[2][0].signal.aborted).toBe(false);
    assertMasked();
    await settle(() => second.resolve([inquiry({ part_name: partB })]));
    await ready(partB);
    await settle(() => {});
    expect(state.load).toHaveBeenCalledTimes(3);
    expect(state.channels).toHaveLength(1);
  });

  it("allows a current event to refresh an idle-invalidated query without exposing its cached rows", async () => {
    const view = show();
    await ready();
    await invalidate(view.client, currentQuery(view.client).queryKey);
    assertMasked();
    const pending = deferred<unknown>();
    state.load.mockReturnValueOnce(pending.promise);
    act(() => {
      void realtime()();
    });
    await waitFor(() => expect(state.load).toHaveBeenCalledTimes(2));
    assertMasked();
    await settle(() => pending.resolve([inquiry()]));
    await ready();
    expect(state.channels).toHaveLength(1);
  });

  it.each(["account", "loading", "signout", "unmount"] as const)(
    "retires pending dirty hints and raw event callbacks on committed %s cleanup",
    async (transition) => {
      const pending = deferred<unknown>();
      state.load.mockReturnValueOnce(pending.promise);
      const view = show();
      const oldChannel = state.channels[0];
      const callback = realtime(oldChannel);
      const invalidation = vi.spyOn(view.client, "invalidateQueries");
      act(() => {
        void callback();
      });
      if (transition === "unmount") view.unmount();
      else {
        if (transition === "account") state.accountId = accountB;
        if (transition === "loading") state.loading = true;
        if (transition === "signout") state.accountId = null;
        view.rerender(view.view());
        if (transition === "account") await ready();
      }
      const before = state.load.mock.calls.length;
      const getter = vi.fn(() => {
        throw new Error("Retired event payload must not be read");
      });
      const payload = Object.defineProperty({}, "new", { get: getter });
      act(() => {
        void callback(payload);
      });
      await settle(() => pending.resolve([inquiry({ part_name: "Retired dirty result" })]));
      expect(getter).not.toHaveBeenCalled();
      expect(state.load).toHaveBeenCalledTimes(before);
      expect(invalidation).not.toHaveBeenCalled();
      expect(state.remove.mock.calls.filter(([channel]) => channel === oldChannel)).toEqual([
        [oldChannel],
      ]);
      expect(screen.queryByText("Retired dirty result")).not.toBeInTheDocument();
    },
  );

  it("does not revive a dirty old A lease after observed account A-B-A", async () => {
    const old = deferred<unknown>();
    state.load.mockReturnValueOnce(old.promise);
    const view = show();
    const oldChannel = state.channels[0];
    const callback = realtime(oldChannel);
    act(() => {
      void callback();
    });
    state.accountId = accountB;
    view.rerender(view.view());
    await ready();
    state.accountId = accountA;
    view.rerender(view.view());
    await ready();
    const invalidation = vi.spyOn(view.client, "invalidateQueries");
    act(() => {
      void callback();
    });
    await settle(() => old.resolve([inquiry({ part_name: "Old dirty A result" })]));
    expect(invalidation).not.toHaveBeenCalled();
    expect(state.load).toHaveBeenCalledTimes(3);
    expect(screen.queryByText("Old dirty A result")).not.toBeInTheDocument();
    expect(new Set(state.channels.map((channel) => channel.topic)).size).toBe(3);
  });

  it("uses distinct StrictMode replay leases and only the current callback can dispatch", async () => {
    const view = show(newClient(), true);
    await ready();
    expect(state.channels).toHaveLength(2);
    expect(new Set(state.channels.map((channel) => channel.topic)).size).toBe(2);
    const first = state.channels[0];
    const second = state.channels[1];
    expect(state.remove).toHaveBeenCalledExactlyOnceWith(first);
    const invalidation = vi.spyOn(view.client, "invalidateQueries");
    act(() => {
      void realtime(first)();
    });
    expect(invalidation).not.toHaveBeenCalled();
    act(() => {
      void realtime(second)();
    });
    await waitFor(() => expect(invalidation).toHaveBeenCalledTimes(1));
    await ready();
    view.unmount();
    expect(state.remove.mock.calls).toEqual([[first], [second]]);
  });

  it.each(["registration", "subscription"] as const)(
    "retires a %s setup failure with one exact owned removal and no automatic resubscribe",
    async (failure) => {
      const fail = () => {
        throw new Error("Synthetic channel setup failed");
      };
      if (failure === "registration") state.onRegistration = fail;
      else state.onSubscribe = fail;
      const view = show();
      await ready();
      const channel = state.channels[0];
      expect(state.channels).toHaveLength(1);
      expect(state.remove).toHaveBeenCalledExactlyOnceWith(channel);
      const invalidation = vi.spyOn(view.client, "invalidateQueries");
      act(() => {
        void realtime(channel)();
      });
      expect(invalidation).not.toHaveBeenCalled();
      view.unmount();
      expect(state.remove).toHaveBeenCalledTimes(1);
    },
  );

  it.each(["throw", "reject"] as const)(
    "contains an owned removal %s without retrying or removing unrelated channels",
    async (failure) => {
      const view = show();
      await ready();
      const channel = state.channels[0];
      if (failure === "throw")
        state.remove.mockImplementation(() => {
          throw new Error("Synthetic remove failed");
        });
      else state.remove.mockRejectedValue(new Error("Synthetic remove failed"));
      view.unmount();
      await settle(() => {});
      expect(state.remove).toHaveBeenCalledExactlyOnceWith(channel);
      expect(state.channels).toHaveLength(1);
    },
  );

  it("retires the lease before a reentrant owned-removal callback can invalidate", async () => {
    const view = show();
    await ready();
    const callback = realtime();
    const invalidation = vi.spyOn(view.client, "invalidateQueries");
    state.remove.mockImplementation(async () => {
      void callback();
      return "ok";
    });
    view.unmount();
    expect(state.remove).toHaveBeenCalledTimes(1);
    expect(invalidation).not.toHaveBeenCalled();
  });

  it("does not restart a drain after an invalidation synchronously commits unmount", async () => {
    const view = show();
    await ready();
    const callback = realtime();
    const key = currentQuery(view.client).queryKey;
    const invalidation = vi.spyOn(view.client, "invalidateQueries").mockImplementation(() => {
      view.unmount();
      return Promise.resolve();
    });
    act(() => {
      void callback();
    });
    await settle(() => {});
    expect(invalidation).toHaveBeenCalledExactlyOnceWith(
      { queryKey: key, exact: true },
      { cancelRefetch: false },
    );
    expect(state.remove).toHaveBeenCalledTimes(1);
    act(() => {
      void callback();
    });
    expect(invalidation).toHaveBeenCalledTimes(1);
    expect(state.load).toHaveBeenCalledTimes(1);
  });
});
