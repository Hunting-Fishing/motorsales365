import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { focusManager, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  WorkspaceNotificationsProvider,
  useWorkspaceNotifications,
} from "./notifications-provider";

type Row = Record<string, unknown> & { id: string };
type Notifications = {
  ownerId: string | null;
  tow: Row[];
  inquiries: Row[];
  bookings: Row[];
  messages: Row[];
};
type ReadRequest = { data: { businessId: string }; signal?: AbortSignal };
type Filter = { event: string; schema: string; table: string; filter: string };
type Registration = { event: string; filter: Filter; callback: (payload: unknown) => void };
type Channel = { name: string; registrations: Registration[]; subscribe: ReturnType<typeof vi.fn> };
type ToastOptions = { description?: string; action?: { label: string; onClick: () => void } };
type Context = ReturnType<typeof useWorkspaceNotifications>;
const state = vi.hoisted(() => ({
  account: "" as string | null,
  loading: false,
  read: vi.fn<(options: ReadRequest) => Promise<Notifications>>(),
  responses: [] as Array<Notifications | Promise<Notifications>>,
  activeReads: 0,
  maxActiveReads: 0,
  navigate: vi.fn(),
  removeChannel: vi.fn(),
  channels: [] as Channel[],
  contexts: [] as Context[],
  error: vi.fn<(title: string, options?: ToastOptions) => string>(),
  success: vi.fn<(title: string, options?: ToastOptions) => string>(),
  info: vi.fn<(title: string, options?: ToastOptions) => string>(),
  dismiss: vi.fn(),
  toasts: [] as Array<{ title: string; options?: ToastOptions }>,
  play: vi.fn<() => Promise<void>>(),
  browserCount: 0,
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
        on: (event: string, filter: Filter, callback: Registration["callback"]) => {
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

const accountA = "c1000000-0000-4000-8000-000000000001";
const accountB = "c1000000-0000-4000-8000-000000000002";
const businessA = "c2000000-0000-4000-8000-000000000001";
const businessB = "c2000000-0000-4000-8000-000000000002";
const ownerA = "c3000000-0000-4000-8000-000000000001";
const ownerB = "c3000000-0000-4000-8000-000000000002";
const clients: QueryClient[] = [];
let originalWindowNotification: PropertyDescriptor | undefined;
class SyntheticNotification {
  static permission: NotificationPermission = "granted";
  static requestPermission = vi.fn<() => Promise<NotificationPermission>>();
  onclick: (() => void) | null = null;
  onclose: (() => void) | null = null;
  close = vi.fn();
  constructor() {
    state.browserCount++;
  }
}
class SyntheticAudio {
  volume = 1;
  play = () => state.play();
}
function data(label = "A", ownerId: string | null = ownerA): Notifications {
  return {
    ownerId,
    tow: [],
    inquiries: [],
    bookings: [],
    messages: [{ id: `snapshot-${label}`, body: `VERIFIED-${label}` }],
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
function enqueue(...responses: Array<Notifications | Promise<Notifications>>) {
  state.responses.push(...responses);
}
function Probe() {
  const context = useWorkspaceNotifications();
  state.contexts.push(context);
  return (
    <section>
      <p data-testid="status">{context.status}</p>
      <p data-testid="counts">{JSON.stringify(context.counts)}</p>
      {context.data && <p data-testid="private">{JSON.stringify(context.data)}</p>}
      <button type="button" onClick={context.refetch}>
        Refresh continuity read
      </button>
    </section>
  );
}
function show(
  client = new QueryClient({
    defaultOptions: { queries: { retry: 3, staleTime: Infinity, gcTime: Infinity } },
  }),
) {
  clients.push(client);
  const view = (businessId = businessA) => (
    <QueryClientProvider client={client}>
      <WorkspaceNotificationsProvider businessId={businessId}>
        <Probe />
      </WorkspaceNotificationsProvider>
    </QueryClientProvider>
  );
  return { ...render(view()), client, view };
}
function current() {
  const value = state.contexts.at(-1);
  if (!value) throw new Error("Missing synthetic continuity context.");
  return value;
}
function channel() {
  const value = state.channels.at(-1);
  if (!value) throw new Error("Missing synthetic continuity channel.");
  return value;
}
function callback(source = channel(), table = "messages", occurrence = 0) {
  const registration = source.registrations.filter((item) => item.filter.table === table)[
    occurrence
  ];
  if (!registration) throw new Error("Missing synthetic continuity registration.");
  return registration.callback;
}
function emit(receive = callback(), id = "unverified-event", body = "RAW-PENDING-PRIVATE-BODY") {
  receive({ new: { id, body } });
}
function refresh() {
  fireEvent.click(screen.getByRole("button", { name: "Refresh continuity read" }));
}
async function ready(label = "A") {
  await waitFor(() => {
    expect(screen.getByTestId("status")).toHaveTextContent("ready");
    expect(screen.getByTestId("private")).toHaveTextContent(`VERIFIED-${label}`);
  });
}
async function readCount(count: number) {
  await waitFor(() => expect(state.read).toHaveBeenCalledTimes(count));
}
async function settle(work: () => void = () => {}) {
  await act(async () => {
    work();
    await Promise.resolve();
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}
function masked(status = "loading") {
  expect(screen.getByTestId("status")).toHaveTextContent(status);
  expect(screen.queryByTestId("private")).not.toBeInTheDocument();
  expect(current().data).toBeUndefined();
  expect(current().counts).toEqual({ tow: 0, inquiries: 0, bookings: 0, messages: 0, total: 0 });
  expect(current().isCurrent()).toBe(false);
}
function noAlerts() {
  expect(state.toasts).toHaveLength(0);
  expect(state.play).not.toHaveBeenCalled();
  expect(state.browserCount).toBe(0);
  expect(state.navigate).not.toHaveBeenCalled();
}
function sameChannel(first: Channel) {
  expect(state.channels).toEqual([first]);
  expect(state.removeChannel).not.toHaveBeenCalled();
  expect(first.subscribe).toHaveBeenCalledTimes(1);
}

beforeEach(() => {
  state.account = accountA;
  state.loading = false;
  state.responses = [];
  state.activeReads = 0;
  state.maxActiveReads = 0;
  state.read.mockReset().mockImplementation(async () => {
    state.activeReads++;
    state.maxActiveReads = Math.max(state.maxActiveReads, state.activeReads);
    try {
      return await (state.responses.shift() ?? data());
    } finally {
      state.activeReads--;
    }
  });
  state.navigate.mockReset();
  state.removeChannel.mockReset().mockResolvedValue("ok");
  state.channels = [];
  state.contexts = [];
  state.toasts = [];
  state.dismiss.mockReset();
  for (const mock of [state.error, state.success, state.info])
    mock.mockReset().mockImplementation((title, options) => {
      state.toasts.push({ title, options });
      return `continuity-toast-${state.toasts.length}`;
    });
  state.play.mockReset().mockResolvedValue(undefined);
  state.browserCount = 0;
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
  focusManager.setFocused(true);
});
afterEach(() => {
  cleanup();
  clients.splice(0).forEach((client) => client.clear());
  focusManager.setFocused(undefined);
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  if (originalWindowNotification)
    Object.defineProperty(window, "Notification", originalWindowNotification);
  else Reflect.deleteProperty(window, "Notification");
});

// Actual provider/React/QueryClient, synthetic transports and browser APIs only.
// A one-bit refresh hint is not row replay, durable delivery, native authority,
// DAO error repair or proof that Supabase/OS delivery succeeds in production.
describe("workspace notification continuity within a private owner lease", () => {
  it("does not subscribe before the first fresh validated read", async () => {
    const initial = deferred<Notifications>();
    enqueue(initial.promise);
    show();
    await readCount(1);
    masked();
    expect(state.channels).toHaveLength(0);
    await settle(() => initial.resolve(data()));
    await ready();
    expect(state.channels).toHaveLength(1);
    noAlerts();
  });

  it("keeps the same lease channel through a manual refetch while masking private content", async () => {
    const pending = deferred<Notifications>();
    show();
    await ready();
    const first = channel();
    enqueue(pending.promise);
    refresh();
    await readCount(2);
    masked();
    sameChannel(first);
    expect(state.read.mock.calls[1][0].signal?.aborted).toBe(false);
    await settle(() => pending.resolve(data("MANUAL")));
    await ready("MANUAL");
    await settle();
    sameChannel(first);
    expect(state.read).toHaveBeenCalledTimes(2);
    noAlerts();
  });

  it("keeps the same lease channel through a focus refetch without cancelling that read", async () => {
    const pending = deferred<Notifications>();
    show();
    await ready();
    const first = channel();
    enqueue(pending.promise);
    act(() => {
      focusManager.setFocused(false);
      focusManager.setFocused(true);
    });
    await readCount(2);
    masked();
    sameChannel(first);
    const signal = state.read.mock.calls[1][0].signal;
    expect(signal?.aborted).toBe(false);
    await settle(() => pending.resolve(data("FOCUS")));
    await ready("FOCUS");
    sameChannel(first);
    expect(signal?.aborted).toBe(false);
    expect(state.read).toHaveBeenCalledTimes(2);
    noAlerts();
  });

  it("preserves a current-ready event alert and its channel through the resulting refetch", async () => {
    const pending = deferred<Notifications>();
    show();
    await ready();
    const first = channel();
    enqueue(pending.promise);
    act(() => {
      emit(callback(first), "ready-event", "CURRENT-READY-EVENT");
    });
    await readCount(2);
    masked();
    sameChannel(first);
    expect(state.toasts).toEqual([
      {
        title: "New message",
        options: expect.objectContaining({
          description: "CURRENT-READY-EVENT",
          action: expect.objectContaining({ label: "View" }),
        }),
      },
    ]);
    expect(state.play).toHaveBeenCalledTimes(1);
    expect(state.browserCount).toBe(1);
    await settle(() => pending.resolve(data("EVENT")));
    await ready("EVENT");
    sameChannel(first);
    act(() => {
      state.toasts[0].options!.action!.onClick();
    });
    expect(state.navigate).toHaveBeenCalledWith({ to: "/dashboard/inbox" });
  });

  it("turns an event during a manual read into one verified follow-up without replaying its payload", async () => {
    const pending = deferred<Notifications>();
    const followUp = deferred<Notifications>();
    show();
    await ready();
    const first = channel();
    enqueue(pending.promise, followUp.promise);
    refresh();
    await readCount(2);
    const signal = state.read.mock.calls[1][0].signal;
    act(() => {
      emit(callback(first));
    });
    masked();
    noAlerts();
    expect(signal?.aborted).toBe(false);
    await settle(() => pending.resolve(data("SNAPSHOT")));
    await readCount(3);
    masked();
    noAlerts();
    expect(state.maxActiveReads).toBe(1);
    expect(signal?.aborted).toBe(false);
    await settle(() => followUp.resolve(data("FOLLOW-UP")));
    await ready("FOLLOW-UP");
    expect(screen.getByTestId("private")).not.toHaveTextContent("RAW-PENDING-PRIVATE-BODY");
    sameChannel(first);
    expect(state.read).toHaveBeenCalledTimes(3);
    noAlerts();
  });

  it("keeps only the first ready alert when more events arrive during its pending event refetch", async () => {
    const pending = deferred<Notifications>();
    const followUp = deferred<Notifications>();
    show();
    await ready();
    const first = channel();
    enqueue(pending.promise, followUp.promise);
    act(() => {
      emit(callback(first), "ready-first", "CURRENT-FIRST-ALERT");
    });
    await readCount(2);
    act(() => {
      emit(callback(first), "pending-second", "RAW-SECOND-PAYLOAD");
    });
    expect(state.toasts).toHaveLength(1);
    expect(state.toasts[0].options?.description).toBe("CURRENT-FIRST-ALERT");
    await settle(() => pending.resolve(data("EVENT-SNAPSHOT")));
    await readCount(3);
    masked();
    await settle(() => followUp.resolve(data("EVENT-FOLLOW-UP")));
    await ready("EVENT-FOLLOW-UP");
    sameChannel(first);
    expect(state.toasts).toHaveLength(1);
    expect(state.play).toHaveBeenCalledTimes(1);
    expect(state.browserCount).toBe(1);
    expect(screen.getByTestId("private")).not.toHaveTextContent("RAW-SECOND-PAYLOAD");
    expect(state.maxActiveReads).toBe(1);
  });

  it("coalesces a burst across all five registrations into a single non-overlapping follow-up", async () => {
    const pending = deferred<Notifications>();
    const followUp = deferred<Notifications>();
    show();
    await ready();
    const first = channel();
    enqueue(pending.promise, followUp.promise);
    refresh();
    await readCount(2);
    act(() => {
      for (let index = 0; index < 20; index++)
        for (const item of first.registrations)
          emit(item.callback, `pending-${index}`, "RAW-COALESCED-PAYLOAD");
    });
    expect(state.read).toHaveBeenCalledTimes(2);
    await settle(() => pending.resolve(data("BURST-SNAPSHOT")));
    await readCount(3);
    expect(state.maxActiveReads).toBe(1);
    expect(state.read.mock.calls[1][0].signal?.aborted).toBe(false);
    await settle(() => followUp.resolve(data("BURST-FOLLOW-UP")));
    await ready("BURST-FOLLOW-UP");
    await settle();
    expect(state.read).toHaveBeenCalledTimes(3);
    sameChannel(first);
    noAlerts();
  });

  it("schedules one further read for events arriving after the first snapshot during the follow-up", async () => {
    const snapshot = deferred<Notifications>();
    const followUp = deferred<Notifications>();
    const final = deferred<Notifications>();
    show();
    await ready();
    const first = channel();
    enqueue(snapshot.promise, followUp.promise, final.promise);
    refresh();
    await readCount(2);
    act(() => {
      emit(callback(first), "before-snapshot");
    });
    await settle(() => snapshot.resolve(data("FIRST-SNAPSHOT")));
    await readCount(3);
    act(() => {
      emit(callback(first), "after-snapshot");
      emit(callback(first), "after-snapshot-again");
    });
    expect(state.read).toHaveBeenCalledTimes(3);
    await settle(() => followUp.resolve(data("SECOND-SNAPSHOT")));
    await readCount(4);
    masked();
    expect(state.maxActiveReads).toBe(1);
    expect(state.read.mock.calls[2][0].signal?.aborted).toBe(false);
    await settle(() => final.resolve(data("FINAL-SNAPSHOT")));
    await ready("FINAL-SNAPSHOT");
    await settle();
    expect(state.read).toHaveBeenCalledTimes(4);
    sameChannel(first);
    noAlerts();
  });

  it("uses an idle invalidation event to start one scoped refresh without exposing cached content", async () => {
    const pending = deferred<Notifications>();
    const view = show();
    await ready();
    const first = channel();
    enqueue(pending.promise);
    act(() => {
      void view.client.invalidateQueries({ queryKey: key(), exact: true, refetchType: "none" });
      expect(current().isCurrent()).toBe(false);
      emit(callback(first));
    });
    await readCount(2);
    masked();
    sameChannel(first);
    noAlerts();
    expect(state.read.mock.calls[1][0].signal?.aborted).toBe(false);
    await settle(() => pending.resolve(data("INVALIDATION-SNAPSHOT")));
    await ready("INVALIDATION-SNAPSHOT");
    await settle();
    expect(state.read).toHaveBeenCalledTimes(2);
    sameChannel(first);
    noAlerts();
  });

  it("does not inspect pending payloads, row IDs or bodies, including throwing accessors", async () => {
    const pending = deferred<Notifications>();
    const followUp = deferred<Notifications>();
    const payloadGetter = vi.fn(() => {
      throw new Error("RAW-PAYLOAD-ACCESS");
    });
    const idGetter = vi.fn(() => {
      throw new Error("RAW-ID-ACCESS");
    });
    const bodyGetter = vi.fn(() => {
      throw new Error("RAW-BODY-ACCESS");
    });
    const payload = Object.defineProperty({}, "new", { get: payloadGetter });
    const row = Object.defineProperties({}, { id: { get: idGetter }, body: { get: bodyGetter } });
    show();
    await ready();
    const first = channel();
    enqueue(pending.promise, followUp.promise);
    refresh();
    await readCount(2);
    act(() => {
      for (const item of first.registrations) {
        item.callback(payload);
        item.callback({ new: row });
        item.callback(null);
      }
    });
    expect(payloadGetter).not.toHaveBeenCalled();
    expect(idGetter).not.toHaveBeenCalled();
    expect(bodyGetter).not.toHaveBeenCalled();
    noAlerts();
    await settle(() => pending.resolve(data("ACCESSOR-SNAPSHOT")));
    await readCount(3);
    await settle(() => followUp.resolve(data("ACCESSOR-FOLLOW-UP")));
    await ready("ACCESSOR-FOLLOW-UP");
    expect(state.read).toHaveBeenCalledTimes(3);
    expect(payloadGetter).not.toHaveBeenCalled();
    expect(idGetter).not.toHaveBeenCalled();
    expect(bodyGetter).not.toHaveBeenCalled();
    noAlerts();
  });

  it("does not add a pending event ID to seen state or replay its raw body after settlement", async () => {
    const pending = deferred<Notifications>();
    const followUp = deferred<Notifications>();
    show();
    await ready();
    const first = channel();
    enqueue(pending.promise, followUp.promise);
    refresh();
    await readCount(2);
    act(() => {
      emit(callback(first), "not-seen-while-pending", "RAW-MUST-NOT-REPLAY");
    });
    await settle(() => pending.resolve(data("ID-SNAPSHOT")));
    await readCount(3);
    await settle(() => followUp.resolve(data("ID-FOLLOW-UP")));
    await ready("ID-FOLLOW-UP");
    noAlerts();
    expect(screen.getByTestId("private")).not.toHaveTextContent("RAW-MUST-NOT-REPLAY");
    act(() => {
      emit(callback(first), "not-seen-while-pending", "CURRENT-NEW-EVENT");
    });
    expect(state.toasts).toHaveLength(1);
    expect(state.toasts[0].options?.description).toBe("CURRENT-NEW-EVENT");
    await ready();
  });

  it.each(["different-owner", "null-owner"] as const)(
    "retires dirty hints and the original channel after a fresh %s result",
    async (mode) => {
      const pending = deferred<Notifications>();
      show();
      await ready();
      const first = channel();
      enqueue(pending.promise);
      refresh();
      await readCount(2);
      act(() => {
        emit(callback(first));
      });
      await settle(() =>
        pending.resolve(data("CHANGED-OWNER", mode === "null-owner" ? null : ownerB)),
      );
      await ready("CHANGED-OWNER");
      await settle();
      expect(state.read).toHaveBeenCalledTimes(2);
      expect(state.removeChannel).toHaveBeenCalledWith(first);
      expect(state.channels).toHaveLength(2);
      expect(channel().registrations).toHaveLength(mode === "null-owner" ? 2 : 5);
      act(() => {
        emit(callback(first), "retired-owner-event");
      });
      await settle();
      expect(state.read).toHaveBeenCalledTimes(2);
      noAlerts();
    },
  );

  it.each(["rejection", "malformed"] as const)(
    "retires a dirty lease after a %s read without automatic retry or hint revival",
    async (mode) => {
      const pending = deferred<Notifications>();
      show();
      await ready();
      const first = channel();
      enqueue(pending.promise);
      refresh();
      await readCount(2);
      act(() => {
        emit(callback(first));
      });
      await settle(() => {
        if (mode === "rejection") pending.reject(new Error("RAW-FAILED-READ"));
        else pending.resolve({ ...data("MALFORMED"), ownerId: " " });
      });
      await waitFor(() => expect(screen.getByTestId("status")).toHaveTextContent("error"));
      masked("error");
      expect(state.removeChannel).toHaveBeenCalledWith(first);
      await settle();
      expect(state.read).toHaveBeenCalledTimes(2);
      act(() => {
        emit(callback(first), "error-retired-event");
      });
      refresh();
      await ready();
      await settle();
      expect(state.read).toHaveBeenCalledTimes(3);
      expect(state.channels).toHaveLength(2);
      noAlerts();
    },
  );

  it.each(["account", "business", "loading", "signout", "unmount"] as const)(
    "retires a pending dirty lease after %s without a follow-up in its replacement scope",
    async (mode) => {
      const pending = deferred<Notifications>();
      const view = show();
      await ready();
      const first = channel();
      enqueue(pending.promise);
      refresh();
      await readCount(2);
      const signal = state.read.mock.calls[1][0].signal;
      act(() => {
        emit(callback(first));
      });
      if (mode === "account") state.account = accountB;
      if (mode === "loading") state.loading = true;
      if (mode === "signout") state.account = null;
      if (mode === "unmount") view.unmount();
      else view.rerender(view.view(mode === "business" ? businessB : businessA));
      expect(signal?.aborted).toBe(true);
      expect(state.removeChannel).toHaveBeenCalledWith(first);
      await settle(() => {
        pending.resolve(data("RETIRED"));
        emit(callback(first), "retired-dirty-event");
      });
      if (mode === "account" || mode === "business") {
        await ready();
        expect(state.read).toHaveBeenCalledTimes(3);
      } else {
        if (mode !== "unmount") masked(mode === "loading" ? "loading" : "inactive");
        expect(state.read).toHaveBeenCalledTimes(2);
      }
      expect(screen.queryByText(/VERIFIED-RETIRED/)).not.toBeInTheDocument();
      noAlerts();
    },
  );

  it("never revives a dirty old account A lease after A-B-A", async () => {
    const pending = deferred<Notifications>();
    const view = show();
    await ready();
    const first = channel();
    enqueue(pending.promise);
    refresh();
    await readCount(2);
    act(() => {
      emit(callback(first));
    });
    state.account = accountB;
    view.rerender(view.view());
    await ready();
    state.account = accountA;
    view.rerender(view.view());
    await ready();
    await settle(() => {
      pending.resolve(data("OLD-A"));
      emit(callback(first), "old-a-event");
    });
    expect(state.read).toHaveBeenCalledTimes(4);
    expect(state.channels).toHaveLength(3);
    noAlerts();
    expect(screen.getByTestId("private")).not.toHaveTextContent("VERIFIED-OLD-A");
  });

  it("never revives the old owner A channel or hint after owner A-B-A", async () => {
    const pending = deferred<Notifications>();
    show();
    await ready();
    const first = channel();
    enqueue(pending.promise);
    refresh();
    await readCount(2);
    act(() => {
      emit(callback(first));
    });
    await settle(() => pending.resolve(data("OWNER-B", ownerB)));
    await ready("OWNER-B");
    enqueue(data("OWNER-A"));
    refresh();
    await ready("OWNER-A");
    act(() => {
      emit(callback(first), "old-owner-a-event");
    });
    await settle();
    expect(state.read).toHaveBeenCalledTimes(3);
    expect(state.channels).toHaveLength(3);
    noAlerts();
    act(() => {
      emit(callback(channel()), "current-owner-a-event", "CURRENT-OWNER-A-EVENT");
    });
    expect(state.toasts).toHaveLength(1);
    await ready();
  });

  it("still rejects malformed row IDs while fresh without making the lease dirty", async () => {
    show();
    await ready();
    const first = channel();
    act(() => {
      for (const row of [null, {}, { id: 42 }, { id: " " }]) callback(first)({ new: row });
    });
    await settle();
    expect(state.read).toHaveBeenCalledTimes(1);
    sameChannel(first);
    noAlerts();
  });

  it("limits ready-event invalidation and dirty follow-up to the exact current account/business query", async () => {
    const pending = deferred<Notifications>();
    const followUp = deferred<Notifications>();
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false, gcTime: Infinity } },
    });
    const unrelated = [
      key(accountB, businessA),
      key(accountA, businessB),
      ["workspace-notifications", businessA],
    ];
    for (const queryKey of unrelated) client.setQueryData(queryKey, data("UNRELATED"));
    const prior = unrelated.map((queryKey) => client.getQueryState(queryKey));
    show(client);
    await ready();
    const first = channel();
    enqueue(pending.promise, followUp.promise);
    act(() => {
      emit(callback(first), "exact-ready-event", "CURRENT-EXACT-EVENT");
    });
    await readCount(2);
    act(() => {
      emit(callback(first), "exact-pending-event");
    });
    await settle(() => pending.resolve(data("EXACT-SNAPSHOT")));
    await readCount(3);
    await settle(() => followUp.resolve(data("EXACT-FOLLOW-UP")));
    await ready("EXACT-FOLLOW-UP");
    unrelated.forEach((queryKey, index) =>
      expect(client.getQueryState(queryKey)).toBe(prior[index]),
    );
    expect(state.read.mock.calls.every(([request]) => request.data.businessId === businessA)).toBe(
      true,
    );
    expect(state.toasts).toHaveLength(1);
    expect(state.maxActiveReads).toBe(1);
    sameChannel(first);
  });
});
