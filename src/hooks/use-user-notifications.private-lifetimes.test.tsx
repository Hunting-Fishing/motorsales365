import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { onlineManager, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useUserNotifications,
} from "./use-user-notifications";
import { MobileTabBar } from "@/components/mobile-tab-bar";

type Options = { limit?: number; category?: string; enabled?: boolean };
type Read = ReturnType<typeof useUserNotifications>;
type Snapshot = {
  read: Read;
  one: ReturnType<typeof useMarkNotificationRead>;
  all: ReturnType<typeof useMarkAllNotificationsRead>;
};
type Data = NonNullable<Read["data"]>;
type Request = { data: { limit: number; category?: string }; signal?: AbortSignal };
const state = vi.hoisted(() => ({
  account: "account-a" as string | null,
  loading: false,
  fetch: vi.fn<(request: Request) => Promise<unknown>>(),
  one: vi.fn<(request: { data: { id: string } }) => Promise<unknown>>(),
  all: vi.fn<() => Promise<unknown>>(),
  values: {} as Record<string, Snapshot>,
}));
vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => ({ user: state.account ? { id: state.account } : null, loading: state.loading }),
}));
vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock("@/lib/user-notifications.functions", () => ({
  listMyNotifications: state.fetch,
  markNotificationRead: state.one,
  markAllNotificationsRead: state.all,
}));
vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to }: { children: React.ReactNode; to: string }) => (
    <a href={to}>{children}</a>
  ),
}));

const clients: QueryClient[] = [];
function data(label = "A", count = 1): Data {
  return {
    items: [
      {
        id: `notification-${label}`,
        category: "messages",
        title: `PRIVATE-TITLE-${label}`,
        body: `PRIVATE-BODY-${label}`,
        link_url: `/synthetic/${label}`,
        read_at: null,
        created_at: "2026-10-18T00:00:00.000Z",
      },
    ],
    unreadCount: count,
  };
}
function key(account = "account-a", category: string | null = null, limit = 20) {
  return ["user-notifications", account, category, limit];
}
function observedKey(client: QueryClient, prefix = key()) {
  const active = client
    .getQueryCache()
    .findAll({ queryKey: prefix })
    .filter((query) => query.isActive());
  expect(active).toHaveLength(1);
  const full = active[0].queryKey;
  expect(full.slice(0, 4)).toEqual(prefix);
  expect(full).toHaveLength(6);
  expect(typeof full[4]).toBe("string");
  expect(String(full[4]).length).toBeGreaterThan(0);
  expect(typeof full[5]).toBe("number");
  expect(Number.isInteger(full[5])).toBe(true);
  expect(Number(full[5])).toBeGreaterThan(0);
  return full;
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
function Probe({ options, name = "main" }: { options?: Options; name?: string }) {
  const read = useUserNotifications(options);
  const one = useMarkNotificationRead(read);
  const all = useMarkAllNotificationsRead(read);
  state.values[name] = { read, one, all };
  return (
    <section>
      <p data-testid={`${name}-status`}>{read.privateStatus}</p>
      <p data-testid={`${name}-flags`}>
        {String(read.isLoading)}|{String(read.isFetching)}|{String(read.isError)}|
        {String(read.isSuccess)}
      </p>
      {read.data && <p data-testid={`${name}-private`}>{JSON.stringify(read.data)}</p>}
      {read.error && <p>{read.error.message}</p>}
      <p data-testid={`${name}-one-error`}>{one.error?.message}</p>
      <p data-testid={`${name}-all-error`}>{all.error?.message}</p>
    </section>
  );
}
function newClient() {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: 3, staleTime: Infinity, gcTime: Infinity },
      mutations: { retry: 3 },
    },
  });
  clients.push(client);
  return client;
}
function show(options?: Options, client = newClient(), strict = false) {
  const view = (nextOptions = options, second = false) => (
    <QueryClientProvider client={client}>
      <Probe options={nextOptions} />
      {second && <Probe options={nextOptions} name="second" />}
    </QueryClientProvider>
  );
  return { ...render(view(), { reactStrictMode: strict }), client, view };
}
function current(name = "main") {
  const snapshot = state.values[name];
  if (!snapshot) throw new Error("Missing synthetic personal-notification hook snapshot.");
  return snapshot;
}
async function ready(label = "A", name = "main") {
  await waitFor(() => {
    expect(screen.getByTestId(`${name}-status`)).toHaveTextContent("ready");
    expect(screen.getByTestId(`${name}-private`)).toHaveTextContent(`PRIVATE-TITLE-${label}`);
  });
}
function masked(status?: string, name = "main") {
  if (status) expect(screen.getByTestId(`${name}-status`)).toHaveTextContent(status);
  expect(screen.queryByTestId(`${name}-private`)).not.toBeInTheDocument();
  expect(current(name).read.data).toBeUndefined();
  expect(current(name).read.isCurrent()).toBe(false);
}
function guard(read: Read, blocked = true) {
  const event = { preventDefault: vi.fn(), stopPropagation: vi.fn() };
  read.guardNavigation(event as unknown as React.MouseEvent<HTMLAnchorElement>);
  expect(event.preventDefault).toHaveBeenCalledTimes(blocked ? 1 : 0);
  expect(event.stopPropagation).toHaveBeenCalledTimes(blocked ? 1 : 0);
}
async function settle(work: () => void = () => {}) {
  await act(async () => {
    work();
    await Promise.resolve();
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

beforeEach(() => {
  state.account = "account-a";
  state.loading = false;
  state.values = {};
  state.fetch
    .mockReset()
    .mockImplementation(async () => data(state.account === "account-b" ? "B" : "A"));
  state.one.mockReset().mockResolvedValue({ ok: true });
  state.all.mockReset().mockResolvedValue({ ok: true });
  onlineManager.setOnline(true);
});
afterEach(() => {
  cleanup();
  clients.splice(0).forEach((client) => client.clear());
  onlineManager.setOnline(true);
  vi.restoreAllMocks();
});

// Synthetic server ACKs are not affected-row proof. Client single-flight is
// scope-local, not global serialization or cancellation of a dispatched write.
// Listener/OS delivery and the server's ignored unread-count error remain gaps.
describe("personal notification hook private lifetimes", () => {
  it("preserves defaults/DTO/signal/prefix/poll with fresh-only options and current navigation", async () => {
    const view = show();
    await ready();
    expect(state.fetch).toHaveBeenCalledTimes(1);
    expect(state.fetch.mock.calls[0][0].data).toEqual({ limit: 20, category: undefined });
    expect(state.fetch.mock.calls[0][0].signal).toBeInstanceOf(AbortSignal);
    const query = view.client
      .getQueryCache()
      .find({ queryKey: observedKey(view.client), exact: true });
    expect(query!.options).toMatchObject({
      gcTime: 0,
      staleTime: 0,
      retry: false,
      structuralSharing: false,
      refetchOnMount: "always",
      refetchInterval: 60_000,
    });
    expect(Reflect.get(query!.options, "placeholderData")).toBeUndefined();
    guard(current().read, false);
    expect(current().read.isSuccess).toBe(true);
    expect(current().read.error).toBeNull();
  });

  it("preserves explicit category/limit DTOs and retains account-compatible prefix invalidation", async () => {
    const view = show({ category: "messages", limit: 7 });
    await ready();
    expect(state.fetch.mock.calls[0][0].data).toEqual({ limit: 7, category: "messages" });
    expect(
      view.client.getQueryData(observedKey(view.client, key("account-a", "messages", 7))),
    ).toBeDefined();
    expect(
      view.client
        .getQueryCache()
        .findAll({ queryKey: ["user-notifications", "account-a"] })
        .filter((query) => query.isActive()),
    ).toHaveLength(1);
  });

  it.each(["loading", "signed-out", "disabled"] as const)(
    "provides inactive masked state without reads or writes while %s",
    async (mode) => {
      if (mode === "loading") state.loading = true;
      if (mode === "signed-out") state.account = null;
      show(mode === "disabled" ? { enabled: false } : undefined);
      masked("inactive");
      const snapshot = current();
      let value: unknown;
      await act(async () => {
        value = await snapshot.read.refetch();
        snapshot.read.retry();
        snapshot.one.mutate("notification-A");
        snapshot.all.mutate();
      });
      expect(value).toBeUndefined();
      expect(state.fetch).not.toHaveBeenCalled();
      expect(state.one).not.toHaveBeenCalled();
      expect(state.all).not.toHaveBeenCalled();
      guard(snapshot.read);
    },
  );

  it.each(["valid", "malformed"] as const)(
    "masks inherited %s same-account and old unscoped caches until a fresh scope read",
    async (shape) => {
      const pending = deferred<unknown>();
      state.fetch.mockReturnValueOnce(pending.promise);
      const client = newClient();
      client.setQueryData(["user-notifications", "all", 20], data("LEGACY"));
      client.setQueryData(
        key(),
        shape === "valid" ? data("CACHED") : { items: null, unreadCount: 1 },
      );
      show(undefined, client);
      masked("loading");
      await settle(() => pending.resolve(data()));
      await ready();
    },
  );

  it("keeps query failures generic and makes an explicit current retry usable", async () => {
    state.fetch.mockRejectedValueOnce(new Error("PRIVATE-QUERY-ERROR"));
    show();
    await waitFor(() => expect(screen.getByTestId("main-status")).toHaveTextContent("error"));
    masked("error");
    expect(current().read.error?.message).toBe("Notifications unavailable.");
    expect(screen.queryByText("PRIVATE-QUERY-ERROR")).not.toBeInTheDocument();
    expect(state.fetch).toHaveBeenCalledTimes(1);
    act(() => {
      current().read.retry();
    });
    await ready();
    expect(state.fetch).toHaveBeenCalledTimes(2);
  });

  it.each([
    "null",
    "negative-count",
    "fractional-count",
    "blank-id",
    "missing-body",
    "missing-items",
  ] as const)("rejects malformed %s data before exposing rows or writes", async (mode) => {
    const value = data();
    const bad =
      mode === "null"
        ? null
        : mode === "negative-count"
          ? { ...value, unreadCount: -1 }
          : mode === "fractional-count"
            ? { ...value, unreadCount: 1.5 }
            : mode === "blank-id"
              ? { ...value, items: [{ ...value.items[0], id: " " }] }
              : mode === "missing-body"
                ? { ...value, items: [{ ...value.items[0], body: undefined }] }
                : { unreadCount: 1 };
    state.fetch.mockResolvedValueOnce(bad);
    show();
    await waitFor(() => expect(screen.getByTestId("main-status")).toHaveTextContent("error"));
    masked("error");
    expect(state.one).not.toHaveBeenCalled();
    expect(state.all).not.toHaveBeenCalled();
  });

  it.each(
    (["account", "loading", "signout", "disabled", "category", "limit"] as const).flatMap((mode) =>
      (["resolve", "reject"] as const).map((outcome) => ({ mode, outcome })),
    ),
  )(
    "suppresses a pending old $outcome after $mode scope retirement without returning private refetch data",
    async ({ mode, outcome }) => {
      const pending = deferred<unknown>();
      state.fetch.mockReturnValueOnce(pending.promise);
      const view = show();
      await waitFor(() => expect(state.fetch).toHaveBeenCalledTimes(1));
      const old = current();
      if (mode === "account") state.account = "account-b";
      if (mode === "loading") state.loading = true;
      if (mode === "signout") state.account = null;
      const options =
        mode === "disabled"
          ? { enabled: false }
          : mode === "category"
            ? { category: "messages" }
            : mode === "limit"
              ? { limit: 1 }
              : undefined;
      view.rerender(view.view(options));
      await settle(() => {
        if (outcome === "resolve") pending.resolve(data("RETIRED"));
        else pending.reject(new Error("PRIVATE-LATE-READ"));
      });
      if (mode === "account") await ready("B");
      else if (mode === "category" || mode === "limit") await ready();
      else masked("inactive");
      let result: unknown;
      await act(async () => {
        result = await old.read.refetch();
        old.read.retry();
      });
      expect(result).toBeUndefined();
      guard(old.read);
      expect(screen.queryByText(/PRIVATE-TITLE-RETIRED|PRIVATE-LATE-READ/)).not.toBeInTheDocument();
    },
  );

  it("requires observed fresh A-B-A scope reads and never revives old A callbacks", async () => {
    const view = show();
    await ready();
    const oldA = current();
    state.account = "account-b";
    view.rerender(view.view());
    await ready("B");
    const oldB = current();
    state.account = "account-a";
    view.rerender(view.view());
    await ready();
    guard(oldA.read);
    guard(oldB.read);
    guard(current().read, false);
    await act(async () => {
      expect(await oldA.read.refetch()).toBeUndefined();
      oldA.one.mutate("notification-A");
      oldB.all.mutate();
    });
    expect(state.fetch).toHaveBeenCalledTimes(3);
    expect(state.one).not.toHaveBeenCalled();
    expect(state.all).not.toHaveBeenCalled();
  });

  it.each(["loading", "enabled"] as const)(
    "requires a separate fresh read after a %s reactivation while an old read is still unresolved",
    async (mode) => {
      const oldRequest = deferred<unknown>();
      const freshRequest = deferred<unknown>();
      state.fetch.mockReturnValueOnce(oldRequest.promise).mockReturnValueOnce(freshRequest.promise);
      const view = show();
      await waitFor(() => expect(state.fetch).toHaveBeenCalledTimes(1));
      const retired = current();
      const retiredKey = observedKey(view.client);
      if (mode === "loading") state.loading = true;
      view.rerender(view.view(mode === "enabled" ? { enabled: false } : undefined));
      await waitFor(() => expect(screen.getByTestId("main-status")).toHaveTextContent("inactive"));
      masked("inactive");
      state.loading = false;
      view.rerender(view.view());
      await waitFor(() => expect(state.fetch).toHaveBeenCalledTimes(2));
      const freshKey = observedKey(view.client);
      expect(freshKey.slice(0, 5)).toEqual(retiredKey.slice(0, 5));
      expect(Number(freshKey[5])).toBeGreaterThan(Number(retiredKey[5]));
      masked("loading");
      await settle(() => oldRequest.resolve(data("OLD-CYCLE")));
      masked("loading");
      guard(retired.read);
      expect(
        screen.queryByText(/PRIVATE-TITLE-OLD-CYCLE|PRIVATE-BODY-OLD-CYCLE/),
      ).not.toBeInTheDocument();
      await settle(() => freshRequest.resolve(data("CURRENT-CYCLE")));
      await ready("CURRENT-CYCLE");
      guard(current().read, false);
      expect(state.fetch).toHaveBeenCalledTimes(2);
      await act(async () => {
        expect(await retired.read.refetch()).toBeUndefined();
        retired.one.mutate("notification-OLD-CYCLE");
        retired.all.mutate();
      });
      expect(state.one).not.toHaveBeenCalled();
      expect(state.all).not.toHaveBeenCalled();
    },
  );

  it("returns only a safe current refetch payload and blocks a captured old refetch after identical-data replacement", async () => {
    const view = show();
    await ready();
    const old = current();
    state.fetch.mockResolvedValueOnce(data("REFRESHED"));
    let result: unknown;
    await act(async () => {
      result = await old.read.refetch();
    });
    await ready("REFRESHED");
    expect(result).toEqual(data("REFRESHED"));
    const captured = current();
    const exactKey = observedKey(view.client);
    const identical = view.client.getQueryData(exactKey);
    act(() => {
      view.client.setQueryData(exactKey, identical);
      guard(captured.read);
    });
    await act(async () => {
      expect(await captured.read.refetch()).toBeUndefined();
    });
    expect(state.fetch).toHaveBeenCalledTimes(2);
  });

  it("masks idle invalidation, permits one current non-cancelling refresh and blocks the captured refresh later", async () => {
    const view = show();
    await ready();
    const old = current();
    const exactKey = observedKey(view.client);
    act(() => {
      void view.client.invalidateQueries({ queryKey: exactKey, exact: true, refetchType: "none" });
      guard(old.read);
    });
    masked("loading");
    expect(current().read.canRefetch).toBe(true);
    const refresh = current().read.refetch;
    const pending = deferred<unknown>();
    state.fetch.mockReturnValueOnce(pending.promise);
    let first: Promise<unknown> | undefined;
    let second: Promise<unknown> | undefined;
    act(() => {
      first = refresh();
      second = refresh();
    });
    await waitFor(() => expect(state.fetch).toHaveBeenCalledTimes(2));
    expect(state.fetch.mock.calls[1][0].signal?.aborted).toBe(false);
    await settle(() => pending.resolve(data("FRESH")));
    await act(async () => {
      await first;
      expect(await second).toBeUndefined();
    });
    await ready("FRESH");
    await act(async () => {
      expect(await refresh()).toBeUndefined();
    });
    expect(state.fetch).toHaveBeenCalledTimes(2);
  });

  it("does not restart a paused offline read through refetch or retry", async () => {
    onlineManager.setOnline(false);
    const view = show();
    await waitFor(() =>
      expect(view.client.getQueryState(observedKey(view.client))?.fetchStatus).toBe("paused"),
    );
    masked("loading");
    expect(current().read.canRefetch).toBe(false);
    await act(async () => {
      expect(await current().read.refetch()).toBeUndefined();
      current().read.retry();
    });
    expect(state.fetch).not.toHaveBeenCalled();
    act(() => {
      onlineManager.setOnline(true);
    });
    await ready();
    expect(state.fetch).toHaveBeenCalledTimes(1);
  });

  it("requires a new successful read before a newly mounted same-prefix observer can expose inherited rows", async () => {
    const view = show();
    await ready();
    const originalSignal = state.fetch.mock.calls[0][0].signal;
    const pending = deferred<unknown>();
    state.fetch.mockReturnValueOnce(pending.promise);
    view.rerender(view.view(undefined, true));
    await waitFor(() => expect(state.fetch).toHaveBeenCalledTimes(2));
    masked("loading", "second");
    await ready();
    const observers = view.client
      .getQueryCache()
      .findAll({ queryKey: key() })
      .filter((query) => query.isActive());
    expect(observers).toHaveLength(2);
    expect(new Set(observers.map((query) => query.queryKey[4])).size).toBe(2);
    expect(originalSignal?.aborted).toBe(false);
    guard(current().read, false);
    await settle(() => pending.resolve(data("SECOND")));
    await ready();
    await ready("SECOND", "second");
    guard(current("second").read, false);
    const firstRefresh = deferred<unknown>();
    const secondRefresh = deferred<unknown>();
    state.fetch
      .mockReturnValueOnce(firstRefresh.promise)
      .mockReturnValueOnce(secondRefresh.promise);
    act(() => {
      void view.client.invalidateQueries({ queryKey: ["user-notifications", "account-a"] });
    });
    await waitFor(() => expect(state.fetch).toHaveBeenCalledTimes(4));
    masked("loading");
    masked("loading", "second");
    await settle(() => {
      firstRefresh.resolve(data("BOTH"));
      secondRefresh.resolve(data("BOTH"));
    });
    await ready("BOTH");
    await ready("BOTH", "second");
  });

  it("requires fresh reads on unkeyed same-account remount and remains usable under root StrictMode", async () => {
    const client = newClient();
    const original = show(undefined, client);
    await ready();
    const old = current();
    original.unmount();
    const pending = deferred<unknown>();
    state.fetch.mockReturnValueOnce(pending.promise);
    show(undefined, client, true);
    masked("loading");
    guard(old.read);
    await settle(() => pending.resolve(data("REMOUNT")));
    await ready("REMOUNT");
    guard(current().read, false);
    expect(state.fetch.mock.calls.length).toBeGreaterThanOrEqual(2);
  });

  it.each(["one", "all"] as const)(
    "preserves the current %s writer DTO and invalidates only its originating account prefix without optimistic read changes",
    async (kind) => {
      const view = show();
      await ready();
      const other = key("account-b");
      view.client.setQueryData(other, data("OTHER"));
      const otherState = view.client.getQueryState(other);
      const invalidate = vi.spyOn(view.client, "invalidateQueries");
      const pending = deferred<unknown>();
      state[kind].mockReturnValueOnce(pending.promise);
      const oldData = current().read.data;
      let result: Promise<unknown> | undefined;
      act(() => {
        result =
          kind === "one"
            ? current().one.mutateAsync("notification-A")
            : current().all.mutateAsync();
      });
      await waitFor(() => expect(state[kind]).toHaveBeenCalledTimes(1));
      expect(current().read.data).toBe(oldData);
      expect(current().read.data?.unreadCount).toBe(1);
      expect(state[kind].mock.calls).toEqual(
        kind === "one" ? [[{ data: { id: "notification-A" } }]] : [[]],
      );
      await settle(() => pending.resolve({ ok: true }));
      await act(async () => {
        await result;
      });
      await ready();
      expect(invalidate).toHaveBeenCalledWith({ queryKey: ["user-notifications", "account-a"] });
      expect(invalidate).toHaveBeenCalledTimes(1);
      expect(view.client.getQueryState(other)).toBe(otherState);
      expect(current().read.data?.unreadCount).toBe(1);
      expect(current().read.data?.items[0].read_at).toBeNull();
      expect(view.client.getMutationCache().getAll().at(-1)?.options.retry).toBe(false);
    },
  );

  it("requires a currently displayed unread row or positive unread count before accepting writes", async () => {
    const value = data();
    value.items[0].read_at = "2026-10-18T01:00:00.000Z";
    value.unreadCount = 0;
    state.fetch.mockResolvedValue(value);
    show();
    await ready();
    await act(async () => {
      expect(await current().one.mutateAsync("foreign-notification")).toBeUndefined();
      expect(await current().one.mutateAsync("notification-A")).toBeUndefined();
      expect(await current().all.mutateAsync()).toBeUndefined();
    });
    expect(state.one).not.toHaveBeenCalled();
    expect(state.all).not.toHaveBeenCalled();
  });

  it("shares synchronous single-flight across bound mark-one and mark-all callbacks", async () => {
    const pending = deferred<unknown>();
    state.one.mockReturnValueOnce(pending.promise);
    show();
    await ready();
    const snapshot = current();
    act(() => {
      snapshot.one.mutate("notification-A");
      snapshot.one.mutate("notification-A");
      snapshot.all.mutate();
    });
    await waitFor(() => expect(state.one).toHaveBeenCalledTimes(1));
    expect(state.all).not.toHaveBeenCalled();
    await settle(() => pending.resolve({ ok: true }));
    await ready();
  });

  it.each(["reject", "false", "missing", "null"] as const)(
    "contains a current %s writer outcome in generic state with no invalidation or automatic retry",
    async (outcome) => {
      const view = show();
      await ready();
      const invalidate = vi.spyOn(view.client, "invalidateQueries");
      if (outcome === "reject") state.one.mockRejectedValueOnce(new Error("PRIVATE-WRITER-DETAIL"));
      else
        state.one.mockResolvedValueOnce(
          outcome === "false" ? { ok: false } : outcome === "missing" ? {} : null,
        );
      await act(async () => {
        expect(await current().one.mutateAsync("notification-A")).toBeUndefined();
      });
      await waitFor(() => expect(current().one.isError).toBe(true));
      expect(current().one.error?.message).toBe("Could not confirm notification update.");
      expect(screen.queryByText("PRIVATE-WRITER-DETAIL")).not.toBeInTheDocument();
      expect(state.one).toHaveBeenCalledTimes(1);
      expect(invalidate).not.toHaveBeenCalled();
    },
  );

  it("rechecks the ticket before actual dispatch if an exact state replacement happens after mutateAsync entry", async () => {
    const view = show();
    await ready();
    const old = current();
    const exactKey = observedKey(view.client);
    let result: Promise<unknown> | undefined;
    act(() => {
      result = old.one.mutateAsync("notification-A");
      view.client.setQueryData(exactKey, data("NEW"));
    });
    await act(async () => {
      expect(await result).toBeUndefined();
    });
    await ready("NEW");
    expect(state.one).not.toHaveBeenCalled();
  });

  it.each(["resolve", "reject"] as const)(
    "suppresses a late writer %s across observed account A-B-A without invalidating or returning its ACK",
    async (outcome) => {
      const pending = deferred<unknown>();
      state.one.mockReturnValueOnce(pending.promise);
      const view = show();
      await ready();
      const old = current();
      const invalidate = vi.spyOn(view.client, "invalidateQueries");
      let result: Promise<unknown> | undefined;
      act(() => {
        result = old.one.mutateAsync("notification-A");
      });
      await waitFor(() => expect(state.one).toHaveBeenCalledTimes(1));
      state.account = "account-b";
      view.rerender(view.view());
      await ready("B");
      state.account = "account-a";
      view.rerender(view.view());
      await ready();
      await settle(() => {
        if (outcome === "resolve") pending.resolve({ ok: true });
        else pending.reject(new Error("PRIVATE-LATE-WRITE"));
      });
      await act(async () => {
        expect(await result).toBeUndefined();
      });
      expect(invalidate).not.toHaveBeenCalled();
      expect(current().one.isError).toBe(false);
      expect(current().one.isPending).toBe(false);
      expect(current().one.error).toBeNull();
    },
  );

  it.each(["account", "loading", "disabled", "category"] as const)(
    "blocks captured mutate/mutateAsync/read actions after %s retirement",
    async (mode) => {
      const view = show();
      await ready();
      const old = current();
      if (mode === "account") state.account = "account-b";
      if (mode === "loading") state.loading = true;
      view.rerender(
        view.view(
          mode === "disabled"
            ? { enabled: false }
            : mode === "category"
              ? { category: "messages" }
              : undefined,
        ),
      );
      if (mode === "account") await ready("B");
      else if (mode === "category") await ready();
      else masked("inactive");
      await act(async () => {
        old.one.mutate("notification-A");
        old.all.mutate();
        expect(await old.one.mutateAsync("notification-A")).toBeUndefined();
        expect(await old.all.mutateAsync()).toBeUndefined();
      });
      expect(state.one).not.toHaveBeenCalled();
      expect(state.all).not.toHaveBeenCalled();
      guard(old.read);
    },
  );

  it("masks the actual unkeyed mobile Inbox badge through loading and account transitions", async () => {
    state.fetch.mockResolvedValueOnce(data("A", 137));
    const client = newClient();
    const view = () => (
      <QueryClientProvider client={client}>
        <MobileTabBar />
      </QueryClientProvider>
    );
    const mounted = render(view());
    await waitFor(() => expect(screen.getByText("99+")).toBeInTheDocument());
    expect(state.fetch.mock.calls[0][0].data).toEqual({ limit: 1, category: "messages" });
    state.loading = true;
    mounted.rerender(view());
    expect(screen.queryByText("99+")).not.toBeInTheDocument();
    const pending = deferred<unknown>();
    state.fetch.mockReturnValueOnce(pending.promise);
    state.account = "account-b";
    state.loading = false;
    mounted.rerender(view());
    expect(screen.queryByText("99+")).not.toBeInTheDocument();
    expect(screen.getAllByRole("link")).toHaveLength(5);
    await settle(() => pending.resolve(data("B", 2)));
    await waitFor(() => expect(screen.getByText("2")).toBeInTheDocument());
  });
});
