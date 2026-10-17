import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { CreativeNotificationsPanel } from "./creative-notifications-panel";

type Request = { data: { limit: number; category?: string }; signal?: AbortSignal };
type LinkProps = {
  to: string;
  children: React.ReactNode;
  className?: string;
  onClick?: (event: React.MouseEvent<HTMLAnchorElement>) => void;
  onAuxClick?: (event: React.MouseEvent<HTMLAnchorElement>) => void;
};
const state = vi.hoisted(() => ({
  account: "account-a" as string | null,
  loading: false,
  fetch: vi.fn<(request: Request) => Promise<unknown>>(),
  one: vi.fn<(request: { data: { id: string } }) => Promise<unknown>>(),
  all: vi.fn<() => Promise<unknown>>(),
  links: new Set<{ current: LinkProps }>(),
  navigation: [] as Array<{ to: string; auxiliary: boolean }>,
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
  Link: (props: LinkProps) => {
    const ref = React.useRef(props);
    ref.current = props;
    React.useLayoutEffect(() => {
      state.links.add(ref);
      return () => {
        state.links.delete(ref);
      };
    }, []);
    return (
      <a
        href={props.to}
        className={props.className}
        onClick={(event) => {
          props.onClick?.(event);
          if (!event.defaultPrevented) state.navigation.push({ to: props.to, auxiliary: false });
          event.preventDefault();
        }}
        onAuxClick={(event) => {
          props.onAuxClick?.(event);
          if (!event.defaultPrevented) state.navigation.push({ to: props.to, auxiliary: true });
          event.preventDefault();
        }}
      >
        {props.children}
      </a>
    );
  },
}));
vi.mock("@/components/ui/popover", () => ({
  Popover: ({ children }: { children: React.ReactNode }) => <section>{children}</section>,
  PopoverTrigger: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  PopoverContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

const clients: QueryClient[] = [];
function data(label = "A", unreadCount = 1) {
  return {
    items: [
      {
        id: `notification-${label}`,
        category: "ad_creative_approved",
        title: `PRIVATE-TITLE-${label}`,
        body: `PRIVATE-BODY-${label}`,
        link_url: `/synthetic/${label}`,
        read_at: null,
        created_at: "2026-10-18T00:00:00.000Z",
      },
    ],
    unreadCount,
  };
}
function key(account = "account-a") {
  return ["user-notifications", account, null, 15];
}
function observedKey(client: QueryClient) {
  const active = client
    .getQueryCache()
    .findAll({ queryKey: key() })
    .filter((query) => query.isActive());
  expect(active).toHaveLength(1);
  const full = active[0].queryKey;
  expect(full.slice(0, 4)).toEqual(key());
  expect(full).toHaveLength(6);
  expect(typeof full[4]).toBe("string");
  expect(typeof full[5]).toBe("number");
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
function show(
  client = new QueryClient({
    defaultOptions: {
      queries: { retry: 3, staleTime: Infinity, gcTime: Infinity },
      mutations: { retry: 3 },
    },
  }),
  strict = false,
) {
  clients.push(client);
  const view = () => (
    <QueryClientProvider client={client}>
      <CreativeNotificationsPanel />
    </QueryClientProvider>
  );
  return { ...render(view(), { reactStrictMode: strict }), client, view };
}
function currentLink() {
  const value = Array.from(state.links, (ref) => ref.current)[0];
  if (!value) throw new Error("Missing synthetic current notification link.");
  return value;
}
function invoke(link: LinkProps, auxiliary = false) {
  let prevented = false;
  const event = {
    defaultPrevented: false,
    preventDefault: vi.fn(() => {
      prevented = true;
      event.defaultPrevented = true;
    }),
    stopPropagation: vi.fn(),
  };
  (auxiliary ? link.onAuxClick : link.onClick)?.(
    event as unknown as React.MouseEvent<HTMLAnchorElement>,
  );
  if (!prevented) state.navigation.push({ to: link.to, auxiliary });
  return event;
}
function raw(button: HTMLElement) {
  const property = Object.getOwnPropertyNames(button).find((name) =>
    name.startsWith("__reactProps$"),
  );
  const props: unknown = property ? Reflect.get(button, property) : undefined;
  if (
    !props ||
    typeof props !== "object" ||
    !("onClick" in props) ||
    typeof props.onClick !== "function"
  )
    throw new Error("Missing synthetic panel button callback.");
  return props.onClick as (event?: {
    preventDefault: () => void;
    stopPropagation: () => void;
  }) => void;
}
function markedButton() {
  return screen.getByRole("button", { name: "Mark read" });
}
function markAllButton() {
  return screen.getByRole("button", { name: "Mark all read" });
}
async function ready(label = "A") {
  await waitFor(() => expect(screen.getByText(`PRIVATE-TITLE-${label}`)).toBeInTheDocument());
}
function masked() {
  expect(screen.queryByText(/PRIVATE-TITLE-|PRIVATE-BODY-/)).not.toBeInTheDocument();
  expect(state.links.size).toBe(0);
  expect(screen.queryByText("You're all caught up.")).not.toBeInTheDocument();
  expect(markAllButton()).toBeDisabled();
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
  state.links.clear();
  state.navigation = [];
  state.fetch
    .mockReset()
    .mockImplementation(async () => data(state.account === "account-b" ? "B" : "A"));
  state.one.mockReset().mockResolvedValue({ ok: true });
  state.all.mockReset().mockResolvedValue({ ok: true });
});
afterEach(() => {
  cleanup();
  clients.splice(0).forEach((client) => client.clear());
  vi.restoreAllMocks();
});

// Actual panel/hooks/React/QueryClient; fake Auth/transports and thin Popover/Link.
// No real messages/permission prompts, native authority, listener acceptance,
// write cancellation, affected-row or reliable-delivery claim.
describe("creative notification panel private lifetimes", () => {
  it("preserves current rows, limit15 DTO, body, unread badge and click-to-mark navigation", async () => {
    show();
    await ready();
    expect(screen.getByText("PRIVATE-BODY-A")).toBeInTheDocument();
    expect(state.fetch.mock.calls[0][0].data).toEqual({ limit: 15, category: undefined });
    expect(state.fetch.mock.calls[0][0].signal).toBeInstanceOf(AbortSignal);
    expect(screen.getByRole("button", { name: /Notifications 1/ })).toBeInTheDocument();
    act(() => {
      const event = invoke(currentLink());
      expect(event.preventDefault).not.toHaveBeenCalled();
    });
    await waitFor(() => expect(state.one).toHaveBeenCalledWith({ data: { id: "notification-A" } }));
    expect(state.navigation).toEqual([{ to: "/synthetic/A", auxiliary: false }]);
  });

  it("keeps current auxiliary navigation without adding an unintended mark operation", async () => {
    show();
    await ready();
    const event = invoke(currentLink(), true);
    expect(event.preventDefault).not.toHaveBeenCalled();
    expect(state.navigation).toEqual([{ to: "/synthetic/A", auxiliary: true }]);
    expect(state.one).not.toHaveBeenCalled();
    expect(state.all).not.toHaveBeenCalled();
  });

  it("keeps the explicit row mark button from navigating or bubbling into a duplicate mark", async () => {
    show();
    await ready();
    const handler = raw(markedButton());
    const event = { preventDefault: vi.fn(), stopPropagation: vi.fn() };
    act(() => {
      handler(event);
    });
    await waitFor(() => expect(state.one).toHaveBeenCalledTimes(1));
    expect(event.preventDefault).toHaveBeenCalledTimes(1);
    expect(event.stopPropagation).toHaveBeenCalledTimes(1);
    expect(state.navigation).toHaveLength(0);
  });

  it("preserves mark-all DTO and a capped badge without optimistic zeroing or affected-row assumptions", async () => {
    const pending = deferred<unknown>();
    state.all.mockReturnValueOnce(pending.promise);
    state.fetch.mockImplementation(async () => data("A", 19));
    show();
    await ready();
    expect(screen.getByRole("button", { name: /Notifications 9\+/ })).toBeInTheDocument();
    fireEvent.click(markAllButton());
    await waitFor(() => expect(state.all).toHaveBeenCalledTimes(1));
    expect(state.all.mock.calls).toEqual([[]]);
    expect(screen.getByText("PRIVATE-TITLE-A")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Notifications 9\+/ })).toBeInTheDocument();
    await settle(() => pending.resolve({ ok: true }));
    await ready();
    expect(screen.getByRole("button", { name: /Notifications 9\+/ })).toBeInTheDocument();
  });

  it.each(["loading", "signed-out"] as const)(
    "shows inactive masked UI, never caught-up or a stale badge, while %s",
    (mode) => {
      if (mode === "loading") state.loading = true;
      else state.account = null;
      show();
      masked();
      expect(screen.getByText("Sign in to view notifications.")).toBeInTheDocument();
      expect(state.fetch).not.toHaveBeenCalled();
    },
  );

  it("masks pending reads rather than fabricating all-caught-up", async () => {
    const pending = deferred<unknown>();
    state.fetch.mockReturnValueOnce(pending.promise);
    show();
    masked();
    expect(screen.getByText("Loading…")).toBeInTheDocument();
    await settle(() => pending.resolve(data()));
    await ready();
  });

  it("contains read errors in generic explicit-refresh UI without raw detail or false empty state", async () => {
    state.fetch.mockRejectedValueOnce(new Error("PRIVATE-READ-DETAIL"));
    show();
    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent("Notifications unavailable."),
    );
    masked();
    expect(screen.queryByText("PRIVATE-READ-DETAIL")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Refresh notifications" }));
    await ready();
    expect(state.fetch).toHaveBeenCalledTimes(2);
  });

  it("rejects malformed responses instead of exposing rows or reporting caught-up", async () => {
    state.fetch.mockResolvedValueOnce({ ...data(), unreadCount: -1 });
    show();
    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent("Notifications unavailable."),
    );
    masked();
  });

  it("reports caught-up only for a fresh zero-item zero-unread response", async () => {
    state.fetch.mockResolvedValueOnce({ items: [], unreadCount: 0 });
    show();
    await waitFor(() => expect(screen.getByText("You're all caught up.")).toBeInTheDocument());
    expect(markAllButton()).toBeDisabled();
  });

  it("does not call a positive unread count with no returned rows all-caught-up", async () => {
    state.fetch.mockResolvedValueOnce({ items: [], unreadCount: 4 });
    show();
    await waitFor(() =>
      expect(screen.getByText("No notification details in this view.")).toBeInTheDocument(),
    );
    expect(screen.queryByText("You're all caught up.")).not.toBeInTheDocument();
    expect(markAllButton()).toBeEnabled();
  });

  it("masks inherited same-account and old shared cache rows until a fresh read", async () => {
    const pending = deferred<unknown>();
    state.fetch.mockReturnValueOnce(pending.promise);
    const client = new QueryClient({
      defaultOptions: { queries: { staleTime: Infinity, gcTime: Infinity } },
    });
    client.setQueryData(["user-notifications", "all", 15], data("SHARED", 19));
    client.setQueryData(key(), data("CACHED", 19));
    show(client);
    masked();
    expect(screen.queryByText("9+")).not.toBeInTheDocument();
    await settle(() => pending.resolve(data()));
    await ready();
  });

  it.each(["account", "loading", "signout", "invalidation", "identical-state"] as const)(
    "blocks captured navigation, row mark and mark-all after %s retirement",
    async (mode) => {
      const view = show();
      await ready();
      const oldLink = currentLink();
      const oldOne = raw(markedButton());
      const oldAll = raw(markAllButton());
      if (mode === "account") state.account = "account-b";
      if (mode === "loading") state.loading = true;
      if (mode === "signout") state.account = null;
      if (mode === "account" || mode === "loading" || mode === "signout")
        view.rerender(view.view());
      else {
        const exactKey = observedKey(view.client);
        act(() => {
          if (mode === "invalidation")
            void view.client.invalidateQueries({
              queryKey: exactKey,
              exact: true,
              refetchType: "none",
            });
          else view.client.setQueryData(exactKey, view.client.getQueryData(exactKey));
        });
      }
      act(() => {
        for (const aux of [false, true]) {
          const event = invoke(oldLink, aux);
          expect(event.preventDefault).toHaveBeenCalledTimes(1);
          expect(event.stopPropagation).toHaveBeenCalledTimes(1);
        }
        oldOne({ preventDefault: vi.fn(), stopPropagation: vi.fn() });
        oldAll();
      });
      await settle();
      expect(state.one).not.toHaveBeenCalled();
      expect(state.all).not.toHaveBeenCalled();
      expect(state.navigation).toHaveLength(0);
      if (mode === "account") await ready("B");
      else if (mode === "identical-state") await ready();
      else masked();
    },
  );

  it("keeps old A and B row navigation and mark callbacks retired after observed A-B-A", async () => {
    const view = show();
    await ready();
    const oldA = { link: currentLink(), mark: raw(markedButton()), all: raw(markAllButton()) };
    state.account = "account-b";
    view.rerender(view.view());
    await ready("B");
    const oldB = { link: currentLink(), mark: raw(markedButton()), all: raw(markAllButton()) };
    state.account = "account-a";
    view.rerender(view.view());
    await ready();
    act(() => {
      for (const old of [oldA, oldB]) {
        expect(invoke(old.link).preventDefault).toHaveBeenCalled();
        expect(invoke(old.link, true).preventDefault).toHaveBeenCalled();
        old.mark({ preventDefault: vi.fn(), stopPropagation: vi.fn() });
        old.all();
      }
    });
    await settle();
    expect(state.one).not.toHaveBeenCalled();
    expect(state.all).not.toHaveBeenCalled();
    expect(state.navigation).toHaveLength(0);
    expect(invoke(currentLink(), true).preventDefault).not.toHaveBeenCalled();
  });

  it.each(["resolve", "reject"] as const)(
    "suppresses late %s writer feedback and invalidation after observed A-B-A",
    async (outcome) => {
      const pending = deferred<unknown>();
      state.one.mockReturnValueOnce(pending.promise);
      const view = show();
      await ready();
      fireEvent.click(markedButton());
      await waitFor(() => expect(state.one).toHaveBeenCalledTimes(1));
      const invalidate = vi.spyOn(view.client, "invalidateQueries");
      state.account = "account-b";
      view.rerender(view.view());
      await ready("B");
      state.account = "account-a";
      view.rerender(view.view());
      await ready();
      await settle(() => {
        if (outcome === "resolve") pending.resolve({ ok: true });
        else pending.reject(new Error("PRIVATE-LATE-MARK"));
      });
      expect(invalidate).not.toHaveBeenCalled();
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
      expect(screen.queryByText("PRIVATE-LATE-MARK")).not.toBeInTheDocument();
      expect(markAllButton()).toBeEnabled();
    },
  );

  it("presents current mark failure generically and permits a fresh read instead of claiming reconciliation", async () => {
    state.one.mockRejectedValueOnce(new Error("PRIVATE-MARK-DETAIL"));
    show();
    await ready();
    fireEvent.click(markedButton());
    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Could not confirm notification update. Refresh to check its status.",
      ),
    );
    expect(screen.queryByText("PRIVATE-MARK-DETAIL")).not.toBeInTheDocument();
    expect(state.one).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "Refresh notifications" }));
    await ready();
    await waitFor(() => expect(screen.queryByRole("alert")).not.toBeInTheDocument());
  });

  it("guards the captured idle-invalidated refresh while allowing its current single-flight refresh", async () => {
    const view = show();
    await ready();
    const exactKey = observedKey(view.client);
    act(() => {
      void view.client.invalidateQueries({ queryKey: exactKey, exact: true, refetchType: "none" });
    });
    masked();
    const refresh = raw(screen.getByRole("button", { name: "Refresh notifications" }));
    const pending = deferred<unknown>();
    state.fetch.mockReturnValueOnce(pending.promise);
    act(() => {
      refresh();
      refresh();
    });
    await waitFor(() => expect(state.fetch).toHaveBeenCalledTimes(2));
    masked();
    await settle(() => pending.resolve(data()));
    await ready();
    act(() => {
      refresh();
    });
    await settle();
    expect(state.fetch).toHaveBeenCalledTimes(2);
  });

  it("retires a captured read-error refresh after account replacement", async () => {
    state.fetch.mockRejectedValueOnce(new Error("PRIVATE-READ"));
    const view = show();
    await waitFor(() => expect(screen.getByRole("alert")).toBeInTheDocument());
    const refresh = raw(screen.getByRole("button", { name: "Refresh notifications" }));
    state.account = "account-b";
    view.rerender(view.view());
    await ready("B");
    act(() => {
      refresh();
    });
    await settle();
    expect(state.fetch).toHaveBeenCalledTimes(2);
  });

  it("keeps root StrictMode lifetimes usable without assuming duplicate read counts", async () => {
    show(undefined, true);
    await ready();
    expect(state.fetch.mock.calls.length).toBeGreaterThanOrEqual(1);
    expect(invoke(currentLink(), true).preventDefault).not.toHaveBeenCalled();
    expect(state.one).not.toHaveBeenCalled();
  });
});
