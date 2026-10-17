import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  WorkspaceNotificationsProvider,
  useWorkspaceNotifications,
} from "./notifications-provider";

type Row = Record<string, unknown> & { id: string };
type Notifications = {
  tow: Row[];
  inquiries: Row[];
  bookings: Row[];
  messages: Row[];
  ownerId: string | null;
};
type ReadRequest = { data: { businessId: string }; signal?: AbortSignal };
type Registration = {
  event: string;
  filter: { event: string; schema: string; table: string; filter: string };
  callback: (payload: { new: unknown }) => void;
};
type Channel = { name: string; registrations: Registration[]; subscribe: ReturnType<typeof vi.fn> };
type ToastOptions = {
  description?: string;
  duration?: number;
  action?: { label: string; onClick: () => void };
  onAutoClose?: (toast: unknown) => void;
  onDismiss?: (toast: unknown) => void;
};
type ToastRecord = {
  id: string;
  variant: "error" | "success" | "info";
  title: string;
  options?: ToastOptions;
};
type Context = ReturnType<typeof useWorkspaceNotifications>;
const state = vi.hoisted(() => ({
  account: "" as string | null,
  loading: false,
  read: vi.fn<(options: ReadRequest) => Promise<Notifications>>(),
  navigate: vi.fn(),
  removeChannel: vi.fn(),
  channels: [] as Channel[],
  contexts: [] as Context[],
  error: vi.fn<(title: string, options?: ToastOptions) => string>(),
  success: vi.fn<(title: string, options?: ToastOptions) => string>(),
  info: vi.fn<(title: string, options?: ToastOptions) => string>(),
  dismiss: vi.fn(),
  toasts: [] as ToastRecord[],
  nextToast: 0,
  permission: vi.fn<() => Promise<NotificationPermission>>(),
  audioSources: [] as string[],
  play: vi.fn<() => Promise<void>>(),
  onAudioCreate: undefined as (() => void) | undefined,
  onToastCreate: undefined as (() => void) | undefined,
  onNotificationCreate: undefined as (() => void) | undefined,
}));
vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => ({ user: state.account ? { id: state.account } : null, loading: state.loading }),
}));
vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => state.navigate }));
vi.mock("@/lib/workspace-notifications.functions", () => ({
  getWorkspaceNotifications: state.read,
}));
vi.mock("sonner", () => ({
  toast: { error: state.error, success: state.success, info: state.info, dismiss: state.dismiss },
}));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    channel: (name: string) => {
      const registrations: Registration[] = [];
      const channel = {
        name,
        registrations,
        on: (event: string, filter: Registration["filter"], callback: Registration["callback"]) => {
          registrations.push({ event, filter, callback });
          return channel;
        },
        subscribe: vi.fn(() => channel),
      };
      state.channels.push(channel);
      return channel;
    },
    removeChannel: state.removeChannel,
  },
}));

const accountA = "b1000000-0000-4000-8000-000000000001";
const accountB = "b1000000-0000-4000-8000-000000000002";
const businessA = "b2000000-0000-4000-8000-000000000001";
const businessB = "b2000000-0000-4000-8000-000000000002";
const ownerA = "b3000000-0000-4000-8000-000000000001";
const ownerB = "b3000000-0000-4000-8000-000000000002";
const timestamp = "2026-10-18T00:00:00.000Z";
const clients: QueryClient[] = [];
const browserNotifications: SyntheticNotification[] = [];
let originalWindowNotification: PropertyDescriptor | undefined;

class SyntheticNotification {
  static permission: NotificationPermission = "granted";
  static requestPermission = () => state.permission();
  onclick: (() => void) | null = null;
  onclose: (() => void) | null = null;
  close = vi.fn();
  constructor(
    public title: string,
    public options?: NotificationOptions,
  ) {
    browserNotifications.push(this);
    state.onNotificationCreate?.();
  }
}
class SyntheticAudio {
  volume = 1;
  play = () => state.play();
  pause = vi.fn();
  constructor(source: string) {
    state.audioSources.push(source);
    state.onAudioCreate?.();
  }
}
function data(suffix = "A", ownerId: string | null = ownerA): Notifications {
  return {
    ownerId,
    tow: [
      {
        id: `tow-${suffix}`,
        vehicle_summary: `PRIVATE-TOW-${suffix}`,
        pickup_city: "Synthetic city",
        created_at: timestamp,
      },
    ],
    inquiries: [
      {
        id: `inquiry-${suffix}`,
        name: `PRIVATE-INQUIRY-${suffix}`,
        message: `PRIVATE-INQUIRY-BODY-${suffix}`,
        created_at: timestamp,
      },
    ],
    bookings: [
      {
        id: `booking-${suffix}`,
        customer_name: `PRIVATE-BOOKING-${suffix}`,
        starts_at: timestamp,
        created_at: timestamp,
      },
    ],
    messages: [
      { id: `message-${suffix}`, body: `PRIVATE-MESSAGE-${suffix}`, created_at: timestamp },
    ],
  };
}
function key(account = accountA, business = businessA) {
  return ["workspace-notifications", account, business];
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
function Probe() {
  const context = useWorkspaceNotifications();
  state.contexts.push(context);
  return (
    <section>
      <p data-testid="status">{context.status}</p>
      <p data-testid="flags">
        {String(context.isReady)}|{String(context.isError)}|{String(context.isLoading)}
      </p>
      <p data-testid="counts">{JSON.stringify(context.counts)}</p>
      <p data-testid="permission">{context.browserPermission}</p>
      {context.data && <p data-testid="private">{JSON.stringify(context.data)}</p>}
      <button type="button" onClick={context.refetch}>
        Test refresh
      </button>
      <button type="button" onClick={context.requestBrowserPermission}>
        Test permission
      </button>
    </section>
  );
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
  const view = (businessId = businessA) => (
    <QueryClientProvider client={client}>
      <WorkspaceNotificationsProvider businessId={businessId}>
        <Probe />
      </WorkspaceNotificationsProvider>
    </QueryClientProvider>
  );
  return { ...render(view(), { reactStrictMode: strict }), view, client };
}
function current() {
  const value = state.contexts.at(-1);
  if (!value) throw new Error("Missing synthetic provider context.");
  return value;
}
async function ready(suffix = "A") {
  await waitFor(() => expect(screen.getByTestId("status")).toHaveTextContent("ready"));
  expect(screen.getByTestId("private")).toHaveTextContent(`PRIVATE-MESSAGE-${suffix}`);
}
function masked(status?: string) {
  if (status) expect(screen.getByTestId("status")).toHaveTextContent(status);
  expect(screen.queryByTestId("private")).not.toBeInTheDocument();
  expect(current().data).toBeUndefined();
  expect(current().counts).toEqual({ tow: 0, inquiries: 0, bookings: 0, messages: 0, total: 0 });
  expect(current().isReady).toBe(false);
  expect(current().isCurrent()).toBe(false);
}
function channel() {
  const value = state.channels.at(-1);
  if (!value) throw new Error("Missing synthetic realtime channel.");
  return value;
}
function registration(table = "messages", occurrence = 0, source = channel()) {
  const value = source.registrations.filter((item) => item.filter.table === table)[occurrence];
  if (!value) throw new Error("Missing synthetic realtime registration.");
  return value.callback;
}
function emit(
  callback = registration(),
  row: unknown = { id: "new-message", body: "PRIVATE-LIVE-MESSAGE" },
) {
  callback({ new: row });
}
function toastAction(record = state.toasts.at(-1)) {
  if (!record?.options?.action) throw new Error("Missing synthetic toast action.");
  return record.options.action.onClick;
}
function browserAction(notification = browserNotifications.at(-1)) {
  if (!notification?.onclick) throw new Error("Missing synthetic browser View action.");
  return notification.onclick;
}
async function settle(work: () => void) {
  await act(async () => {
    work();
    await Promise.resolve();
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}
function noEventEffects() {
  expect(state.toasts).toHaveLength(0);
  expect(state.play).not.toHaveBeenCalled();
  expect(browserNotifications).toHaveLength(0);
  expect(state.navigate).not.toHaveBeenCalled();
}

beforeEach(() => {
  state.account = accountA;
  state.loading = false;
  state.read.mockReset().mockImplementation(async () => data());
  state.navigate.mockReset();
  state.removeChannel.mockReset().mockResolvedValue("ok");
  state.channels = [];
  state.contexts = [];
  state.toasts = [];
  state.nextToast = 0;
  state.dismiss.mockReset();
  for (const [variant, mock] of [
    ["error", state.error],
    ["success", state.success],
    ["info", state.info],
  ] as const) {
    mock.mockReset().mockImplementation((title, options) => {
      const id = `synthetic-toast-${++state.nextToast}`;
      state.toasts.push({ id, variant, title, options });
      state.onToastCreate?.();
      return id;
    });
  }
  state.permission.mockReset().mockResolvedValue("granted");
  state.play.mockReset().mockResolvedValue(undefined);
  state.audioSources = [];
  state.onAudioCreate = undefined;
  state.onToastCreate = undefined;
  state.onNotificationCreate = undefined;
  browserNotifications.splice(0);
  SyntheticNotification.permission = "granted";
  originalWindowNotification = Object.getOwnPropertyDescriptor(window, "Notification");
  vi.stubGlobal("Notification", SyntheticNotification);
  if (!Object.is(Reflect.get(window, "Notification"), SyntheticNotification))
    Object.defineProperty(window, "Notification", {
      configurable: true,
      writable: true,
      value: SyntheticNotification,
    });
  vi.stubGlobal("Audio", SyntheticAudio);
  vi.spyOn(document, "hidden", "get").mockReturnValue(true);
  vi.spyOn(window, "focus").mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  clients.splice(0).forEach((client) => client.clear());
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  if (originalWindowNotification)
    Object.defineProperty(window, "Notification", originalWindowNotification);
  else Reflect.deleteProperty(window, "Notification");
});

// Actual provider, React and QueryClient with synthetic Auth/server function,
// realtime callbacks, navigation, toasts, Audio and Notification APIs. No native
// account/RLS, DAO error repair, OS delivery/permission cancellation or live proof.
describe("private workspace notification provider lifetimes", () => {
  it.each(["signed-out", "loading"] as const)(
    "supplies masked fallback context and starts no private effects while %s",
    (mode) => {
      if (mode === "signed-out") state.account = null;
      else state.loading = true;
      const client = newClient();
      client.setQueryData(["workspace-notifications", businessA], data("UNSCOPED"));
      client.setQueryData(key(), data("SCOPED"));
      show(client);
      masked(mode === "signed-out" ? "inactive" : "loading");
      expect(state.read).not.toHaveBeenCalled();
      expect(state.channels).toHaveLength(0);
      act(() => {
        current().refetch();
        current().requestBrowserPermission();
      });
      expect(state.permission).not.toHaveBeenCalled();
      noEventEffects();
    },
  );

  it.each([
    ["null", null],
    ["missing fields", {}],
    ["missing owner", { ...data(), ownerId: undefined }],
    ["non-array messages", { ...data(), messages: null }],
    ["blank row ID", { ...data(), messages: [{ id: " " }] }],
  ])("rejects a malformed resolved notification envelope: %s", async (_label, value) => {
    state.read.mockResolvedValueOnce(value as unknown as Notifications);
    show();
    await waitFor(() => expect(screen.getByTestId("status")).toHaveTextContent("error"));
    masked("error");
    expect(state.read).toHaveBeenCalledTimes(1);
    expect(state.channels).toHaveLength(0);
    noEventEffects();
  });

  it("keeps a valid fresh empty response distinct from a failed read", async () => {
    const empty: Notifications = {
      tow: [],
      inquiries: [],
      bookings: [],
      messages: [],
      ownerId: null,
    };
    state.read.mockResolvedValueOnce(empty);
    show();
    await waitFor(() => expect(screen.getByTestId("status")).toHaveTextContent("ready"));
    expect(current().data).toEqual(empty);
    expect(current().counts.total).toBe(0);
    expect(current().isCurrent()).toBe(true);
    expect(current().isError).toBe(false);
    expect(channel().registrations).toHaveLength(2);
    noEventEffects();
  });

  it("uses no browser permission or popup API when Notification is unsupported", async () => {
    vi.stubGlobal("Notification", undefined);
    show();
    await ready();
    expect(screen.getByTestId("permission")).toHaveTextContent("unsupported");
    act(() => {
      current().requestBrowserPermission();
      emit();
    });
    await ready();
    expect(state.permission).not.toHaveBeenCalled();
    expect(browserNotifications).toHaveLength(0);
    expect(state.toasts).toHaveLength(1);
    expect(state.play).toHaveBeenCalledTimes(1);
  });

  it("preserves the server DTO and current counts with a consumed signal and fresh-only account/business key", async () => {
    const view = show();
    await ready();
    expect(state.read).toHaveBeenCalledTimes(1);
    expect(state.read.mock.calls[0][0].data).toEqual({ businessId: businessA });
    expect(state.read.mock.calls[0][0].signal).toBeInstanceOf(AbortSignal);
    expect(current().counts).toEqual({ tow: 1, inquiries: 1, bookings: 1, messages: 1, total: 4 });
    expect(current().isCurrent()).toBe(true);
    expect(current().isError).toBe(false);
    const query = view.client.getQueryCache().find({ queryKey: key(), exact: true });
    expect(query).toBeDefined();
    expect(query!.options).toMatchObject({
      staleTime: 0,
      gcTime: 0,
      refetchOnMount: "always",
      retry: false,
      structuralSharing: false,
    });
    expect(Reflect.get(query!.options, "placeholderData")).toBeUndefined();
    expect(view.client.getQueryData(["workspace-notifications", businessA])).toBeUndefined();
    view.unmount();
    await waitFor(() => expect(view.client.getQueryCache().getAll()).toHaveLength(0));
  });

  it("masks inherited userless and same-scope cached rows until a fresh read succeeds", async () => {
    const pending = deferred<Notifications>();
    state.read.mockReturnValueOnce(pending.promise);
    const client = newClient();
    client.setQueryData(["workspace-notifications", businessA], data("UNSCOPED"));
    client.setQueryData(key(), data("SCOPED"));
    show(client);
    masked("loading");
    expect(state.channels).toHaveLength(0);
    noEventEffects();
    await settle(() => pending.resolve(data()));
    await ready();
    expect(screen.getByTestId("private")).not.toHaveTextContent("UNSCOPED");
    expect(screen.getByTestId("private")).not.toHaveTextContent("SCOPED");
  });

  it("reports a failed client read through masked error context and permits explicit guarded retry", async () => {
    state.read.mockRejectedValueOnce(new Error("PRIVATE-READ-ERROR"));
    show();
    await waitFor(() => expect(screen.getByTestId("status")).toHaveTextContent("error"));
    masked("error");
    expect(current().isError).toBe(true);
    expect(screen.queryByText("PRIVATE-READ-ERROR")).not.toBeInTheDocument();
    expect(state.read).toHaveBeenCalledTimes(1);
    noEventEffects();
    fireEvent.click(screen.getByRole("button", { name: "Test refresh" }));
    await ready();
    expect(state.read).toHaveBeenCalledTimes(2);
  });

  it.each(["account", "business", "loading", "signout", "unmount"] as const)(
    "aborts a pending read and rejects its late rows after %s retirement",
    async (transition) => {
      const pending = deferred<Notifications>();
      state.read.mockReturnValueOnce(pending.promise);
      const view = show();
      await waitFor(() => expect(state.read).toHaveBeenCalledTimes(1));
      const signal = state.read.mock.calls[0][0].signal;
      state.read.mockResolvedValue(data("B", ownerB));
      if (transition === "account") state.account = accountB;
      if (transition === "loading") state.loading = true;
      if (transition === "signout") state.account = null;
      if (transition === "unmount") view.unmount();
      else view.rerender(view.view(transition === "business" ? businessB : businessA));
      expect(signal?.aborted).toBe(true);
      await settle(() => pending.resolve(data("OLD-PRIVATE")));
      expect(screen.queryByText(/OLD-PRIVATE/)).not.toBeInTheDocument();
      if (transition === "account" || transition === "business") await ready("B");
      else if (transition !== "unmount") masked(transition === "loading" ? "loading" : "inactive");
      noEventEffects();
    },
  );

  it("requires a new A read across A-B-A and ignores both retired pending responses", async () => {
    const oldA = deferred<Notifications>();
    const oldB = deferred<Notifications>();
    const freshA = deferred<Notifications>();
    state.read
      .mockReturnValueOnce(oldA.promise)
      .mockReturnValueOnce(oldB.promise)
      .mockReturnValueOnce(freshA.promise);
    const view = show();
    state.account = accountB;
    view.rerender(view.view());
    state.account = accountA;
    view.rerender(view.view());
    await waitFor(() => expect(state.read).toHaveBeenCalledTimes(3));
    expect(state.read.mock.calls[0][0].signal?.aborted).toBe(true);
    expect(state.read.mock.calls[1][0].signal?.aborted).toBe(true);
    await settle(() => {
      oldA.resolve(data("OLD-A"));
      oldB.resolve(data("OLD-B", ownerB));
    });
    masked("loading");
    expect(state.channels).toHaveLength(0);
    await settle(() => freshA.resolve(data()));
    await ready();
  });

  it("preserves the five INSERT registrations, owner filters and account/business channel identity", async () => {
    show();
    await ready();
    expect(channel().name).toBe(`workspace-notif-${accountA}-${businessA}`);
    expect(channel().registrations.map(({ event, filter }) => ({ event, filter }))).toEqual([
      {
        event: "postgres_changes",
        filter: {
          event: "INSERT",
          schema: "public",
          table: "tow_requests",
          filter: `provider_id=eq.${ownerA}`,
        },
      },
      {
        event: "postgres_changes",
        filter: {
          event: "INSERT",
          schema: "public",
          table: "tow_requests",
          filter: `requested_provider_id=eq.${ownerA}`,
        },
      },
      {
        event: "postgres_changes",
        filter: {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `recipient_id=eq.${ownerA}`,
        },
      },
      {
        event: "postgres_changes",
        filter: {
          event: "INSERT",
          schema: "public",
          table: "business_inquiries",
          filter: `business_id=eq.${businessA}`,
        },
      },
      {
        event: "postgres_changes",
        filter: {
          event: "INSERT",
          schema: "public",
          table: "business_bookings",
          filter: `business_id=eq.${businessA}`,
        },
      },
    ]);
    expect(channel().subscribe).toHaveBeenCalledTimes(1);
  });

  it("retains only the two business registrations when a fresh result has no owner", async () => {
    state.read.mockResolvedValue(data("A", null));
    show();
    await ready();
    expect(channel().registrations.map((item) => item.filter.table)).toEqual([
      "business_inquiries",
      "business_bookings",
    ]);
  });

  it("primes all existing row IDs and rejects duplicate or malformed realtime IDs without effects", async () => {
    show();
    await ready();
    act(() => {
      emit(registration("tow_requests", 0), data().tow[0]);
      emit(registration("tow_requests", 1), data().tow[0]);
      emit(registration("messages"), data().messages[0]);
      emit(registration("business_inquiries"), data().inquiries[0]);
      emit(registration("business_bookings"), data().bookings[0]);
      for (const row of [null, {}, { id: 1 }, { id: " " }]) emit(registration(), row);
    });
    noEventEffects();
    expect(state.read).toHaveBeenCalledTimes(1);
  });

  it.each(["tow", "offer", "message", "inquiry", "booking"] as const)(
    "preserves current %s notification text, variant, chime, browser body and View destination",
    async (kind) => {
      show();
      await ready();
      const body = "PRIVATE-EVENT-BODY-".repeat(10);
      const row = {
        id: `new-${kind}`,
        vehicle_summary: "Synthetic vehicle",
        pickup_city: "Synthetic pickup",
        body,
        name: "Synthetic customer",
        message: body,
        customer_name: "Synthetic booking",
        starts_at: timestamp,
      };
      const callback =
        kind === "tow"
          ? registration("tow_requests", 0)
          : kind === "offer"
            ? registration("tow_requests", 1)
            : registration(
                kind === "inquiry"
                  ? "business_inquiries"
                  : kind === "booking"
                    ? "business_bookings"
                    : "messages",
              );
      act(() => {
        emit(callback, row);
      });
      await ready();
      expect(state.toasts).toHaveLength(1);
      const toast = state.toasts[0];
      const title =
        kind === "tow"
          ? "New tow request"
          : kind === "offer"
            ? "Tow request offered to you"
            : kind === "message"
              ? "New message"
              : kind === "inquiry"
                ? "New inquiry from Synthetic customer"
                : "New booking from Synthetic booking";
      const description =
        kind === "tow" || kind === "offer"
          ? "Synthetic vehicle • Synthetic pickup"
          : kind === "booking"
            ? `Starts ${new Date(timestamp).toLocaleString()}`
            : body.slice(0, 120);
      expect(toast).toMatchObject({
        variant:
          kind === "tow" || kind === "offer" ? "error" : kind === "message" ? "info" : "success",
        title,
        options: { description, duration: 12000, action: { label: "View" } },
      });
      expect(state.play).toHaveBeenCalledTimes(1);
      expect(state.audioSources[0]).toMatch(/^data:audio\/wav;base64,/);
      expect(browserNotifications).toHaveLength(1);
      expect(browserNotifications[0]).toMatchObject({
        title,
        options: { body: description, tag: kind === "offer" ? "tow" : kind },
      });
      act(() => {
        toastAction(toast)();
        browserAction()();
      });
      const destination =
        kind === "tow" || kind === "offer"
          ? { to: "/dashboard/business/$businessId/dispatch", params: { businessId: businessA } }
          : kind === "message"
            ? { to: "/dashboard/inbox" }
            : { to: `/dashboard/business/${businessA}` };
      expect(state.navigate.mock.calls).toEqual([[destination], [destination]]);
      expect(window.focus).toHaveBeenCalledTimes(1);
    },
  );

  it("deduplicates across same-owner refetches while keeping the same channel usable", async () => {
    show();
    await ready();
    const old = registration();
    const retained = channel();
    act(() => {
      emit(old);
    });
    await waitFor(() => expect(state.read).toHaveBeenCalledTimes(2));
    await ready();
    expect(channel()).toBe(retained);
    expect(state.channels).toHaveLength(1);
    act(() => {
      emit(registration());
      emit(old);
    });
    expect(state.toasts).toHaveLength(1);
    expect(state.play).toHaveBeenCalledTimes(1);
    expect(browserNotifications).toHaveLength(1);
    act(() => {
      emit(old, { id: "retained-channel-new-id", body: "PRIVATE-CURRENT-CHANNEL" });
    });
    expect(state.toasts).toHaveLength(2);
    expect(state.toasts[1].options?.description).toBe("PRIVATE-CURRENT-CHANNEL");
    expect(state.play).toHaveBeenCalledTimes(2);
    expect(browserNotifications).toHaveLength(2);
    await waitFor(() => expect(state.read).toHaveBeenCalledTimes(3));
    await ready();
  });

  it("synchronously masks invalidated data and blocks captured read/event/permission witnesses until refresh", async () => {
    SyntheticNotification.permission = "default";
    const view = show();
    await ready();
    const old = current();
    const callback = registration();
    const pending = deferred<Notifications>();
    state.read.mockReturnValueOnce(pending.promise);
    act(() => {
      void view.client.invalidateQueries({ queryKey: key(), exact: true, refetchType: "none" });
      expect(old.isCurrent()).toBe(false);
      emit(callback);
      old.requestBrowserPermission();
    });
    masked("loading");
    noEventEffects();
    expect(state.permission).not.toHaveBeenCalled();
    expect(state.read).toHaveBeenCalledTimes(2);
    await settle(() => pending.resolve(data()));
    await ready();
    expect(old.isCurrent()).toBe(false);
  });

  it("rejects captured read/refetch witnesses while a nonfresh event requests one fresh read", async () => {
    const view = show();
    await ready();
    const old = current();
    const callback = registration();
    const pending = deferred<Notifications>();
    state.read.mockReturnValueOnce(pending.promise);
    act(() => {
      view.client.setQueryData(key(), data("REPLACED"));
      expect(old.isCurrent()).toBe(false);
      emit(callback);
      old.refetch();
    });
    expect(state.read).toHaveBeenCalledTimes(2);
    noEventEffects();
    masked("loading");
    await settle(() => pending.resolve(data("FRESH")));
    await ready("FRESH");
    expect(old.isCurrent()).toBe(false);
    expect(state.read).toHaveBeenCalledTimes(2);
  });

  it("keeps owned View actions through ordinary same-owner refetch, blocked only while pending", async () => {
    const pending = deferred<Notifications>();
    const view = show();
    await ready();
    state.read.mockReturnValueOnce(pending.promise);
    act(() => {
      emit();
    });
    const toast = state.toasts[0];
    const notification = browserNotifications[0];
    const viewToast = toastAction(toast);
    const viewBrowser = browserAction(notification);
    await waitFor(() => expect(state.read).toHaveBeenCalledTimes(2));
    masked("loading");
    act(() => {
      viewToast();
      viewBrowser();
    });
    expect(state.navigate).not.toHaveBeenCalled();
    expect(window.focus).not.toHaveBeenCalled();
    expect(state.dismiss).not.toHaveBeenCalled();
    expect(notification.close).not.toHaveBeenCalled();
    await settle(() => pending.resolve(data()));
    await ready();
    act(() => {
      viewToast();
      viewBrowser();
    });
    expect(state.navigate).toHaveBeenCalledTimes(2);
    expect(notification.close).not.toHaveBeenCalled();
    expect(view.client.getQueryData(key())).toEqual(data());
  });

  it.each(["account", "business", "loading", "signout", "unmount"] as const)(
    "retires callbacks and only its owned toast/browser resources after %s",
    async (transition) => {
      const view = show();
      await ready();
      const callback = registration();
      act(() => {
        emit(callback);
      });
      await ready();
      const toast = state.toasts[0];
      const notification = browserNotifications[0];
      const viewToast = toastAction(toast);
      const viewBrowser = browserAction(notification);
      const unrelatedToast = state.info("UNRELATED-NOTIFICATION");
      const unrelatedBrowser = new SyntheticNotification("UNRELATED-BROWSER");
      state.read.mockResolvedValue(data("B", ownerB));
      if (transition === "account") state.account = accountB;
      if (transition === "loading") state.loading = true;
      if (transition === "signout") state.account = null;
      if (transition === "unmount") view.unmount();
      else view.rerender(view.view(transition === "business" ? businessB : businessA));
      act(() => {
        emit(callback, { id: "retired-new-id", body: "PRIVATE-RETIRED" });
        viewToast();
        viewBrowser();
      });
      expect(state.navigate).not.toHaveBeenCalled();
      expect(window.focus).not.toHaveBeenCalled();
      expect(state.dismiss).toHaveBeenCalledWith(toast.id);
      expect(state.dismiss).not.toHaveBeenCalledWith(unrelatedToast);
      expect(state.dismiss.mock.calls.every(([id]) => id !== undefined)).toBe(true);
      expect(notification.close).toHaveBeenCalledTimes(1);
      expect(notification.onclick).toBeNull();
      expect(unrelatedBrowser.close).not.toHaveBeenCalled();
      expect(state.toasts).toHaveLength(2);
    },
  );

  it("keeps an empty business scope inactive without private reads or resources", () => {
    const client = newClient();
    render(
      <QueryClientProvider client={client}>
        <WorkspaceNotificationsProvider businessId=" ">
          <Probe />
        </WorkspaceNotificationsProvider>
      </QueryClientProvider>,
    );
    masked("inactive");
    expect(state.read).not.toHaveBeenCalled();
    expect(state.channels).toHaveLength(0);
    noEventEffects();
  });

  it("temporarily blocks owned actions after idle invalidation and revives them after a same-owner refresh", async () => {
    const view = show();
    await ready();
    act(() => {
      emit();
    });
    await ready();
    const action = toastAction();
    const notification = browserNotifications[0];
    const browser = browserAction(notification);
    act(() => {
      void view.client.invalidateQueries({ queryKey: key(), exact: true, refetchType: "none" });
      action();
      browser();
    });
    masked("refresh");
    expect(state.navigate).not.toHaveBeenCalled();
    expect(window.focus).not.toHaveBeenCalled();
    expect(state.dismiss).not.toHaveBeenCalled();
    expect(notification.close).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Test refresh" }));
    await ready();
    act(() => {
      action();
      browser();
    });
    expect(state.navigate).toHaveBeenCalledTimes(2);
  });

  it("permanently retires an owner lease through owner A-B-A while permitting fresh owner A events", async () => {
    const view = show();
    await ready();
    act(() => {
      emit();
    });
    await ready();
    const toast = state.toasts[0];
    const notification = browserNotifications[0];
    const action = toastAction(toast);
    const browser = browserAction(notification);
    const oldCallback = registration();
    act(() => {
      view.client.setQueryData(key(), data("OWNER-B", ownerB));
    });
    await ready("OWNER-B");
    expect(state.dismiss).toHaveBeenCalledWith(toast.id);
    expect(notification.close).toHaveBeenCalledTimes(1);
    act(() => {
      view.client.setQueryData(key(), data("OWNER-A"));
    });
    await ready("OWNER-A");
    act(() => {
      action();
      browser();
      emit(oldCallback, { id: "old-owner-callback", body: "PRIVATE-OLD-OWNER" });
    });
    expect(state.navigate).not.toHaveBeenCalled();
    expect(window.focus).not.toHaveBeenCalled();
    expect(state.toasts).toHaveLength(1);
    act(() => {
      emit(registration(), { id: "new-message", body: "PRIVATE-FRESH-OWNER" });
    });
    expect(state.toasts).toHaveLength(2);
    await ready();
  });

  it("does not revive old account A actions after A-B-A and resets event deduplication for the new account lifetime", async () => {
    const view = show();
    await ready();
    act(() => {
      emit();
    });
    await ready();
    const action = toastAction();
    const browser = browserAction();
    const oldCallback = registration();
    state.account = accountB;
    view.rerender(view.view());
    await ready();
    state.account = accountA;
    view.rerender(view.view());
    await ready();
    act(() => {
      action();
      browser();
      emit(oldCallback, { id: "retired-account-event", body: "PRIVATE-OLD-A" });
    });
    expect(state.navigate).not.toHaveBeenCalled();
    expect(state.toasts).toHaveLength(1);
    act(() => {
      emit();
    });
    expect(state.toasts).toHaveLength(2);
    await ready();
  });

  it("retires owned resources on a read error and never revives their actions after recovery", async () => {
    show();
    await ready();
    state.read.mockRejectedValueOnce(new Error("PRIVATE-REFETCH-ERROR"));
    act(() => {
      emit();
    });
    const toast = state.toasts[0];
    const notification = browserNotifications[0];
    const action = toastAction(toast);
    const browser = browserAction(notification);
    await waitFor(() => expect(screen.getByTestId("status")).toHaveTextContent("error"));
    masked("error");
    expect(state.dismiss).toHaveBeenCalledWith(toast.id);
    expect(notification.close).toHaveBeenCalledTimes(1);
    expect(screen.queryByText("PRIVATE-REFETCH-ERROR")).not.toBeInTheDocument();
    act(() => {
      action();
      browser();
    });
    expect(state.navigate).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Test refresh" }));
    await ready();
    act(() => {
      action();
      browser();
    });
    expect(state.navigate).not.toHaveBeenCalled();
    expect(window.focus).not.toHaveBeenCalled();
  });

  it("requests default browser permission once while pending and commits only a current result", async () => {
    SyntheticNotification.permission = "default";
    const permission = deferred<NotificationPermission>();
    state.permission.mockReturnValueOnce(permission.promise);
    show();
    await ready();
    const request = current().requestBrowserPermission;
    act(() => {
      request();
      request();
    });
    expect(state.permission).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("permission")).toHaveTextContent("default");
    await settle(() => permission.resolve("granted"));
    expect(screen.getByTestId("permission")).toHaveTextContent("granted");
    noEventEffects();
  });

  it.each(["granted", "denied"] as const)(
    "does not request browser permission when it is already %s",
    async (permission) => {
      SyntheticNotification.permission = permission;
      show();
      await ready();
      act(() => {
        current().requestBrowserPermission();
      });
      expect(state.permission).not.toHaveBeenCalled();
      expect(screen.getByTestId("permission")).toHaveTextContent(permission);
      noEventEffects();
    },
  );

  it.each(["resolve", "reject"] as const)(
    "ignores a late browser permission %s from a retired account",
    async (outcome) => {
      SyntheticNotification.permission = "default";
      const permission = deferred<NotificationPermission>();
      state.permission.mockReturnValueOnce(permission.promise);
      const view = show();
      await ready();
      act(() => {
        current().requestBrowserPermission();
      });
      state.account = accountB;
      view.rerender(view.view());
      await ready();
      await settle(() => {
        if (outcome === "resolve") permission.resolve("granted");
        else permission.reject(new Error("PRIVATE-PERMISSION-ERROR"));
      });
      expect(screen.getByTestId("permission")).toHaveTextContent("default");
      expect(state.permission).toHaveBeenCalledTimes(1);
      noEventEffects();
    },
  );

  it("contains current permission failures in generic feedback without exposing the raw exception", async () => {
    SyntheticNotification.permission = "default";
    state.permission.mockRejectedValueOnce(new Error("PRIVATE-OS-PERMISSION-ERROR"));
    const view = show();
    await ready();
    fireEvent.click(screen.getByRole("button", { name: "Test permission" }));
    await waitFor(() =>
      expect(state.error).toHaveBeenCalledWith(
        "Browser notification permission could not be requested.",
      ),
    );
    expect(state.toasts).toHaveLength(1);
    expect(JSON.stringify(state.toasts)).not.toContain("PRIVATE-OS-PERMISSION-ERROR");
    expect(screen.getByTestId("permission")).toHaveTextContent("default");
    const id = state.toasts[0].id;
    view.unmount();
    expect(state.dismiss).toHaveBeenCalledWith(id);
  });

  it("does not commit permission against a replaced exact read even within the same account", async () => {
    SyntheticNotification.permission = "default";
    const permission = deferred<NotificationPermission>();
    state.permission.mockReturnValueOnce(permission.promise);
    const view = show();
    await ready();
    act(() => {
      current().requestBrowserPermission();
    });
    act(() => {
      view.client.setQueryData(key(), data("NEW-READ"));
    });
    await ready("NEW-READ");
    await settle(() => permission.resolve("granted"));
    expect(screen.getByTestId("permission")).toHaveTextContent("default");
    noEventEffects();
  });

  it("synchronizes the browser's global permission after a successful same-owner read replaces the requesting read", async () => {
    SyntheticNotification.permission = "default";
    const permission = deferred<NotificationPermission>();
    state.permission.mockReturnValueOnce(permission.promise);
    show();
    await ready();
    const original = current();
    act(() => {
      original.requestBrowserPermission();
    });
    fireEvent.click(screen.getByRole("button", { name: "Test refresh" }));
    await waitFor(() => expect(state.read).toHaveBeenCalledTimes(2));
    await ready();
    expect(original.isCurrent()).toBe(false);
    expect(screen.getByTestId("permission")).toHaveTextContent("default");
    SyntheticNotification.permission = "granted";
    await settle(() => permission.resolve("granted"));
    expect(screen.getByTestId("permission")).toHaveTextContent("granted");
    act(() => {
      current().requestBrowserPermission();
    });
    expect(state.permission).toHaveBeenCalledTimes(1);
    noEventEffects();
  });

  it("defers permission display synchronization while the replacement read is pending until that read becomes fresh", async () => {
    SyntheticNotification.permission = "default";
    const permission = deferred<NotificationPermission>();
    const replacement = deferred<Notifications>();
    state.permission.mockReturnValueOnce(permission.promise);
    show();
    await ready();
    act(() => {
      current().requestBrowserPermission();
    });
    state.read.mockReturnValueOnce(replacement.promise);
    fireEvent.click(screen.getByRole("button", { name: "Test refresh" }));
    await waitFor(() => expect(state.read).toHaveBeenCalledTimes(2));
    masked("loading");
    SyntheticNotification.permission = "granted";
    await settle(() => permission.resolve("granted"));
    masked("loading");
    expect(screen.getByTestId("permission")).toHaveTextContent("default");
    noEventEffects();
    await settle(() => replacement.resolve(data("REFRESHED")));
    await ready("REFRESHED");
    expect(screen.getByTestId("permission")).toHaveTextContent("granted");
    act(() => {
      current().requestBrowserPermission();
    });
    expect(state.permission).toHaveBeenCalledTimes(1);
    noEventEffects();
  });

  it("forgets dismissed, auto-closed and closed owned resources without later dismissing them again", async () => {
    const view = show();
    await ready();
    act(() => {
      emit();
    });
    await ready();
    const first = state.toasts[0];
    const firstBrowser = browserNotifications[0];
    expect(first.options?.onDismiss).toBeTypeOf("function");
    expect(firstBrowser.onclose).toBeTypeOf("function");
    act(() => {
      first.options!.onDismiss!(first);
      firstBrowser.onclose!();
    });
    act(() => {
      emit(registration(), { id: "second-event", body: "PRIVATE-SECOND-EVENT" });
    });
    await ready();
    const second = state.toasts[1];
    const secondBrowser = browserNotifications[1];
    expect(second.options?.onAutoClose).toBeTypeOf("function");
    act(() => {
      second.options!.onAutoClose!(second);
      secondBrowser.onclose!();
    });
    view.unmount();
    expect(state.dismiss).not.toHaveBeenCalled();
    expect(firstBrowser.close).not.toHaveBeenCalled();
    expect(secondBrowser.close).not.toHaveBeenCalled();
  });

  it.each(["audio", "toast", "browser"] as const)(
    "stops subsequent effects when the %s API synchronously retires the provider",
    async (stage) => {
      const view = show();
      await ready();
      const retire = () => view.unmount();
      if (stage === "audio") state.onAudioCreate = retire;
      if (stage === "toast") state.onToastCreate = retire;
      if (stage === "browser") state.onNotificationCreate = retire;
      act(() => {
        emit();
      });
      expect(state.navigate).not.toHaveBeenCalled();
      expect(state.removeChannel).toHaveBeenCalled();
      if (stage === "audio") {
        expect(state.play).not.toHaveBeenCalled();
        expect(state.toasts).toHaveLength(0);
        expect(browserNotifications).toHaveLength(0);
      } else {
        expect(state.toasts).toHaveLength(1);
        expect(state.dismiss).toHaveBeenCalledWith(state.toasts[0].id);
        if (stage === "toast") expect(browserNotifications).toHaveLength(0);
        else {
          expect(browserNotifications).toHaveLength(1);
          expect(browserNotifications[0].close).toHaveBeenCalledTimes(1);
          expect(browserNotifications[0].onclick).toBeNull();
        }
      }
    },
  );

  it("keeps replayed StrictMode read and channel lifetimes isolated while accepting one current event", async () => {
    const view = show(newClient(), true);
    await ready();
    expect(state.read.mock.calls.length).toBeGreaterThanOrEqual(2);
    expect(state.read.mock.calls[0][0].signal?.aborted).toBe(true);
    const currentChannel = channel();
    for (const retired of state.channels.filter((item) => item !== currentChannel)) {
      act(() => {
        emit(registration("messages", 0, retired), {
          id: "retired-strict-event",
          body: "PRIVATE-RETIRED-STRICT",
        });
      });
    }
    noEventEffects();
    act(() => {
      emit(registration("messages", 0, currentChannel));
    });
    expect(state.toasts).toHaveLength(1);
    await ready();
    view.unmount();
    expect(state.removeChannel).toHaveBeenCalledWith(currentChannel);
    expect(browserNotifications[0].close).toHaveBeenCalledTimes(1);
  });
});
