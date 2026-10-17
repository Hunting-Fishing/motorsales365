import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { NotificationsListener } from "./notifications-listener";

type ActionEvent = { preventDefault: () => void };
type Options = {
  id: string;
  description?: string;
  action?: { label: string; onClick: (event: ActionEvent) => void };
  onDismiss: () => void;
  onAutoClose: () => void;
};
type ToastRecord = { title: string; options: Options };
type Filter = { event: string; schema: string; table: string; filter: string };
type Channel = {
  name: string;
  registrations: Array<{ kind: string; filter: Filter; callback: (payload: unknown) => void }>;
  on: (kind: string, filter: Filter, callback: (payload: unknown) => void) => Channel;
  subscribe: ReturnType<typeof vi.fn>;
};
const state = vi.hoisted(() => ({
  account: "account-a" as string | null,
  loading: false,
  channels: [] as Channel[],
  factory: vi.fn(),
  remove: vi.fn(),
  toast: vi.fn<(title: string, options: Options) => string | number>(),
  dismiss: vi.fn(),
  records: [] as ToastRecord[],
  duringToast: undefined as ((record: ToastRecord) => void) | undefined,
  failSetup: undefined as "factory" | "on" | "subscribe" | undefined,
}));
vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => ({ user: state.account ? { id: state.account } : null, loading: state.loading }),
}));
vi.mock("sonner", () => ({ toast: Object.assign(state.toast, { dismiss: state.dismiss }) }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    channel: (name: string) => {
      state.factory(name);
      if (state.failSetup === "factory") throw new Error("SYNTHETIC-FACTORY-FAILURE");
      const channel: Channel = {
        name,
        registrations: [],
        on: (kind, filter, callback) => {
          channel.registrations.push({ kind, filter, callback });
          if (state.failSetup === "on") throw new Error("SYNTHETIC-ON-FAILURE");
          return channel;
        },
        subscribe: vi.fn(() => {
          if (state.failSetup === "subscribe") throw new Error("SYNTHETIC-SUBSCRIBE-FAILURE");
          return channel;
        }),
      };
      state.channels.push(channel);
      return channel;
    },
    removeChannel: state.remove,
  },
}));

const clients: QueryClient[] = [];
function row(id = "event-a", account = "account-a") {
  return {
    id,
    user_id: account,
    title: "PRIVATE-NOTIFICATION-TITLE",
    body: "PRIVATE-NOTIFICATION-BODY",
    link_url: "/synthetic/notification",
  };
}
function show(client = new QueryClient(), strict = false) {
  clients.push(client);
  const view = () => (
    <QueryClientProvider client={client}>
      <NotificationsListener />
    </QueryClientProvider>
  );
  return { ...render(view(), { reactStrictMode: strict }), view, client };
}
function channel() {
  const result = state.channels.at(-1);
  if (!result) throw new Error("Missing synthetic listener channel.");
  return result;
}
function callback(source = channel()) {
  const result = source.registrations[0]?.callback;
  if (!result) throw new Error("Missing synthetic INSERT callback.");
  return result;
}
function emit(value: unknown = row(), receive = callback()) {
  receive({ new: value });
}
function toastRecord() {
  const result = state.records.at(-1);
  if (!result) throw new Error("Missing synthetic listener toast.");
  return result;
}
function action(record = toastRecord()) {
  const result = record.options.action?.onClick;
  if (!result) throw new Error("Missing synthetic Open action.");
  return result;
}
function open(receive = action(), onLocation?: () => void) {
  const originalWindow = globalThis.window;
  const location = { href: "UNCHANGED" };
  const event = { preventDefault: vi.fn() };
  // Only synchronous action execution sees the fake location. Restore before
  // React, awaiting, assertions or any other browser interaction can run.
  try {
    vi.stubGlobal("window", {
      get location() {
        onLocation?.();
        return location;
      },
    });
    receive(event);
  } finally {
    vi.stubGlobal("window", originalWindow);
  }
  return { location, event };
}
async function settle(work: () => void = () => {}) {
  await act(async () => {
    work();
    await Promise.resolve();
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}
function noEventEffects(invalidate: unknown) {
  expect(state.toast).not.toHaveBeenCalled();
  expect(invalidate).not.toHaveBeenCalled();
}

beforeEach(() => {
  state.account = "account-a";
  state.loading = false;
  state.channels = [];
  state.records = [];
  state.duringToast = undefined;
  state.failSetup = undefined;
  state.factory.mockReset();
  state.remove.mockReset().mockResolvedValue("ok");
  state.dismiss.mockReset();
  state.toast.mockReset().mockImplementation((title, options) => {
    const record = { title, options };
    state.records.push(record);
    state.duringToast?.(record);
    return options.id;
  });
});
afterEach(() => {
  cleanup();
  clients.splice(0).forEach((client) => client.clear());
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

// Actual listener/React/QueryClient with synthetic Auth/channel/sonner only.
// No live API/customer notification/OS navigation, native authority, transport
// cleanup verification, exactly-once or reliable-delivery acceptance follows.
describe("personal notification listener private lifetimes", () => {
  it.each(["loading", "signed-out", "blank-id"] as const)(
    "starts no channel or private effects while %s",
    (mode) => {
      if (mode === "loading") state.loading = true;
      if (mode === "signed-out") state.account = null;
      if (mode === "blank-id") state.account = " ";
      const view = show();
      const invalidate = vi.spyOn(view.client, "invalidateQueries");
      expect(state.factory).not.toHaveBeenCalled();
      noEventEffects(invalidate);
      expect(state.remove).not.toHaveBeenCalled();
    },
  );

  it("preserves the targeted INSERT vector/copy/Open destination and current-account-only prefix invalidation", () => {
    const view = show();
    const source = channel();
    const invalidate = vi.spyOn(view.client, "invalidateQueries");
    view.client.setQueryData(["user-notifications", "account-a", null, 20, "reader", 1], {
      synthetic: "A",
    });
    const other = ["user-notifications", "account-b", null, 20, "reader", 1];
    view.client.setQueryData(other, { synthetic: "B" });
    const otherState = view.client.getQueryState(other);
    expect(source.name.startsWith("notif-account-a-")).toBe(true);
    expect(source.registrations.map(({ kind, filter }) => ({ kind, filter }))).toEqual([
      {
        kind: "postgres_changes",
        filter: {
          event: "INSERT",
          schema: "public",
          table: "user_notifications",
          filter: "user_id=eq.account-a",
        },
      },
    ]);
    expect(source.subscribe).toHaveBeenCalledTimes(1);
    act(() => {
      emit();
    });
    const record = toastRecord();
    expect(record.title).toBe("PRIVATE-NOTIFICATION-TITLE");
    expect(record.options).toMatchObject({
      id: `personal-notification-${source.name.slice("notif-account-a-".length)}-1`,
      description: "PRIVATE-NOTIFICATION-BODY",
      action: { label: "Open" },
    });
    expect(invalidate).toHaveBeenCalledTimes(1);
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["user-notifications", "account-a"] });
    expect(view.client.getQueryState(other)).toBe(otherState);
    const result = open();
    expect(result.location.href).toBe("/synthetic/notification");
    expect(result.event.preventDefault).not.toHaveBeenCalled();
  });

  it.each(["nullish", "empty"] as const)(
    "preserves the original %s title/body/link semantics without invented navigation",
    (mode) => {
      show();
      act(() => {
        emit(
          mode === "nullish"
            ? { ...row(), title: null, body: undefined, link_url: null }
            : { ...row(), title: "", body: "", link_url: "" },
        );
      });
      const record = toastRecord();
      expect(record.title).toBe(mode === "nullish" ? "New notification" : "");
      expect(record.options.description).toBe(mode === "nullish" ? undefined : "");
      expect(record.options.action).toBeUndefined();
    },
  );

  it("snapshots the accepted link and permits its registered Open action only once", () => {
    show();
    const eventRow = row();
    act(() => {
      emit(eventRow);
    });
    const receive = action();
    eventRow.link_url = "/synthetic/MUTATED";
    expect(open(receive).location.href).toBe("/synthetic/notification");
    const second = open(receive);
    expect(second.location.href).toBe("UNCHANGED");
    expect(second.event.preventDefault).toHaveBeenCalledTimes(1);
  });

  it("rechecks a ticket after reading location and blocks an action synchronously released by that getter", () => {
    show();
    act(() => {
      emit();
    });
    const record = toastRecord();
    const result = open(action(record), record.options.onDismiss);
    expect(result.location.href).toBe("UNCHANGED");
    expect(result.event.preventDefault).toHaveBeenCalledTimes(1);
  });

  it.each(["getter", "setter"] as const)(
    "contains a location %s failure and never replays the unknown navigation result",
    (mode) => {
      show();
      act(() => {
        emit();
      });
      const receive = action();
      const originalWindow = globalThis.window;
      const assigned: unknown[] = [];
      const location = Object.defineProperty({}, "href", {
        set: (value: unknown) => {
          assigned.push(value);
          throw new Error("SYNTHETIC-HREF-FAILURE");
        },
      });
      const readLocation = vi.fn(() => {
        if (mode === "getter") throw new Error("SYNTHETIC-LOCATION-FAILURE");
        return location;
      });
      const first = { preventDefault: vi.fn() };
      const second = { preventDefault: vi.fn() };
      let thrown: unknown;
      try {
        vi.stubGlobal("window", Object.defineProperty({}, "location", { get: readLocation }));
        try {
          receive(first);
        } catch (error) {
          thrown = error;
        }
        receive(second);
      } finally {
        vi.stubGlobal("window", originalWindow);
      }
      expect(thrown).toBeUndefined();
      expect(readLocation).toHaveBeenCalledTimes(1);
      expect(assigned).toEqual(mode === "setter" ? ["/synthetic/notification"] : []);
      expect(first.preventDefault).toHaveBeenCalledTimes(1);
      expect(second.preventDefault).toHaveBeenCalledTimes(1);
    },
  );

  it("deduplicates an accepted ID inside its lease before reading duplicate private fields", () => {
    const view = show();
    const invalidate = vi.spyOn(view.client, "invalidateQueries");
    act(() => {
      emit();
    });
    const title = vi.fn(() => {
      throw new Error("DUPLICATE-PRIVATE-TITLE");
    });
    const duplicate = Object.defineProperty(row(), "title", { get: title });
    act(() => {
      emit(duplicate);
    });
    expect(title).not.toHaveBeenCalled();
    expect(state.toast).toHaveBeenCalledTimes(1);
    expect(invalidate).toHaveBeenCalledTimes(1);
  });

  it("rejects cross-target rows before reading their ID or private fields", () => {
    const view = show();
    const invalidate = vi.spyOn(view.client, "invalidateQueries");
    const read = vi.fn(() => {
      throw new Error("CROSS-TARGET-PRIVATE-FIELD");
    });
    const cross = Object.defineProperties(
      { user_id: "account-b" },
      { id: { get: read }, title: { get: read }, body: { get: read }, link_url: { get: read } },
    );
    act(() => {
      emit(cross);
    });
    expect(read).not.toHaveBeenCalled();
    noEventEffects(invalidate);
  });

  it.each([
    "missing-new",
    "null",
    "primitive",
    "missing-target",
    "blank-id",
    "numeric-id",
    "numeric-title",
    "object-body",
    "object-link",
  ] as const)("contains malformed %s payloads without a toast or invalidation", (mode) => {
    const view = show();
    const invalidate = vi.spyOn(view.client, "invalidateQueries");
    const malformed =
      mode === "null"
        ? null
        : mode === "primitive"
          ? "PRIVATE-PRIMITIVE"
          : mode === "missing-target"
            ? { ...row(), user_id: undefined }
            : mode === "blank-id"
              ? { ...row(), id: " " }
              : mode === "numeric-id"
                ? { ...row(), id: 5 }
                : mode === "numeric-title"
                  ? { ...row(), title: 5 }
                  : mode === "object-body"
                    ? { ...row(), body: {} }
                    : { ...row(), link_url: {} };
    act(() => {
      if (mode === "missing-new") callback()({});
      else emit(malformed);
    });
    noEventEffects(invalidate);
  });

  it.each(["new", "user_id", "id", "title", "body", "link_url"] as const)(
    "contains a throwing %s getter without private feedback or retries",
    (field) => {
      const view = show();
      const invalidate = vi.spyOn(view.client, "invalidateQueries");
      const getter = vi.fn(() => {
        throw new Error("PRIVATE-GETTER-ERROR");
      });
      const eventRow = row();
      const payload = { new: eventRow };
      Object.defineProperty(field === "new" ? payload : eventRow, field, { get: getter });
      act(() => {
        callback()(payload);
      });
      expect(getter).toHaveBeenCalledTimes(1);
      noEventEffects(invalidate);
    },
  );

  it.each(["new", "user_id", "id", "title", "body", "link_url"] as const)(
    "stops reading remaining payload fields when the %s getter retires its scope",
    (field) => {
      const view = show();
      const invalidate = vi.spyOn(view.client, "invalidateQueries");
      const values: Record<string, unknown> = row();
      const reads: string[] = [];
      const order = ["new", "user_id", "id", "title", "body", "link_url"];
      const eventRow = {};
      for (const name of order.slice(1))
        Object.defineProperty(eventRow, name, {
          get: () => {
            reads.push(name);
            if (name === field) view.unmount();
            return values[name];
          },
        });
      const payload = Object.defineProperty({}, "new", {
        get: () => {
          reads.push("new");
          if (field === "new") view.unmount();
          return eventRow;
        },
      });
      act(() => {
        callback()(payload);
      });
      expect(reads).toEqual(order.slice(0, order.indexOf(field) + 1));
      noEventEffects(invalidate);
      expect(state.remove).toHaveBeenCalledTimes(1);
    },
  );

  it.each(["account", "loading", "signout", "unmount"] as const)(
    "retires captured callbacks/Open and owned resources after %s without reading a late payload getter",
    async (mode) => {
      const view = show();
      const source = channel();
      const receive = callback(source);
      act(() => {
        emit();
      });
      const record = toastRecord();
      const oldOpen = action(record);
      const invalidate = vi.spyOn(view.client, "invalidateQueries");
      const getter = vi.fn(() => {
        throw new Error("RETIRED-PRIVATE-PAYLOAD");
      });
      const payload = Object.defineProperty({}, "new", { get: getter });
      if (mode === "account") state.account = "account-b";
      if (mode === "loading") state.loading = true;
      if (mode === "signout") state.account = null;
      if (mode === "unmount") view.unmount();
      else view.rerender(view.view());
      act(() => {
        receive(payload);
      });
      const result = open(oldOpen);
      expect(getter).not.toHaveBeenCalled();
      expect(result.location.href).toBe("UNCHANGED");
      expect(result.event.preventDefault).toHaveBeenCalledTimes(1);
      expect(state.dismiss).toHaveBeenCalledWith(record.options.id);
      expect(
        state.dismiss.mock.calls.every(([id]) => typeof id === "string" && id.length > 0),
      ).toBe(true);
      expect(state.remove.mock.calls.filter(([removed]) => removed === source)).toHaveLength(1);
      expect(invalidate).not.toHaveBeenCalled();
      await settle();
      expect(state.toast).toHaveBeenCalledTimes(1);
    },
  );

  it("resets seen and resource ownership across observed account A-B-A without reviving old topics or actions", () => {
    const view = show();
    const first = channel();
    const oldA = callback(first);
    act(() => {
      emit(row("same-id"));
    });
    const actionA = action();
    state.account = "account-b";
    view.rerender(view.view());
    const second = channel();
    const oldB = callback(second);
    act(() => {
      emit(row("same-id", "account-b"));
    });
    const actionB = action();
    state.account = "account-a";
    view.rerender(view.view());
    const third = channel();
    act(() => {
      emit(row("late-a"), oldA);
      emit(row("late-b", "account-b"), oldB);
      emit(row("same-id"));
    });
    expect(state.toast).toHaveBeenCalledTimes(3);
    expect(new Set([first.name, second.name, third.name]).size).toBe(3);
    expect(open(actionA).event.preventDefault).toHaveBeenCalled();
    expect(open(actionB).event.preventDefault).toHaveBeenCalled();
    expect(open().location.href).toBe("/synthetic/notification");
  });

  it("allocates a new topic/owned ID on same-account remount and leaves unrelated toast resources alone", () => {
    const client = new QueryClient();
    const original = show(client);
    act(() => {
      emit();
    });
    const first = channel();
    const old = toastRecord();
    state.toast("UNRELATED", { id: "unrelated-toast", onDismiss: () => {}, onAutoClose: () => {} });
    original.unmount();
    expect(state.dismiss).toHaveBeenCalledWith(old.options.id);
    expect(state.dismiss).not.toHaveBeenCalledWith("unrelated-toast");
    show(client);
    const second = channel();
    act(() => {
      emit();
    });
    expect(second.name).not.toBe(first.name);
    expect(toastRecord().options.id).not.toBe(old.options.id);
    expect(open(action(old)).event.preventDefault).toHaveBeenCalled();
    expect(open().location.href).toBe("/synthetic/notification");
  });

  it.each(["onDismiss", "onAutoClose"] as const)(
    "releases the original ticket through %s so it cannot navigate or be dismissed again on retirement",
    (method) => {
      const view = show();
      act(() => {
        emit();
      });
      const record = toastRecord();
      const old = action(record);
      record.options[method]();
      expect(open(old).event.preventDefault).toHaveBeenCalled();
      view.unmount();
      expect(state.dismiss).not.toHaveBeenCalled();
    },
  );

  it("blocks an Open called by the toast host before registration but permits it after the exact returned ID", () => {
    const early: ReturnType<typeof open>[] = [];
    state.duringToast = (record) => {
      early.push(open(action(record)));
    };
    show();
    act(() => {
      emit();
    });
    expect(early).toHaveLength(1);
    expect(early[0].location.href).toBe("UNCHANGED");
    expect(early[0].event.preventDefault).toHaveBeenCalled();
    expect(open().location.href).toBe("/synthetic/notification");
  });

  it("retires a toast synchronously unmounted by its host without invalidation or a usable late Open", () => {
    const view = show();
    const invalidate = vi.spyOn(view.client, "invalidateQueries");
    state.duringToast = () => {
      view.unmount();
      expect(state.dismiss).not.toHaveBeenCalled();
    };
    act(() => {
      emit();
    });
    const record = toastRecord();
    expect(state.dismiss).toHaveBeenCalledWith(record.options.id);
    expect(invalidate).not.toHaveBeenCalled();
    expect(open(action(record)).event.preventDefault).toHaveBeenCalled();
    expect(state.dismiss).toHaveBeenCalledTimes(1);
    expect(state.remove).toHaveBeenCalledTimes(1);
  });

  it("retires a ticket synchronously released before the toast returns without treating it as registered", () => {
    const view = show();
    const invalidate = vi.spyOn(view.client, "invalidateQueries");
    state.duringToast = (record) => record.options.onDismiss();
    act(() => {
      emit();
    });
    const record = toastRecord();
    expect(state.dismiss).toHaveBeenCalledWith(record.options.id);
    expect(invalidate).not.toHaveBeenCalled();
    expect(open(action(record)).event.preventDefault).toHaveBeenCalled();
  });

  it.each(["throw", "mismatch"] as const)(
    "dismisses only its known pre-owned ID on toast %s and never a returned unrelated ID",
    (mode) => {
      const view = show();
      const invalidate = vi.spyOn(view.client, "invalidateQueries");
      state.toast.mockImplementationOnce((title, options) => {
        state.records.push({ title, options });
        if (mode === "throw") throw new Error("SYNTHETIC-TOAST-ERROR");
        return "unrelated-returned-id";
      });
      act(() => {
        emit();
      });
      const record = toastRecord();
      expect(state.dismiss.mock.calls).toEqual([[record.options.id]]);
      expect(state.dismiss).not.toHaveBeenCalledWith("unrelated-returned-id");
      expect(invalidate).not.toHaveBeenCalled();
      expect(open(action(record)).event.preventDefault).toHaveBeenCalled();
    },
  );

  it.each(["throw", "reject"] as const)(
    "contains invalidation %s without a second toast or delivery acknowledgement",
    async (mode) => {
      const view = show();
      const invalidate = vi.spyOn(view.client, "invalidateQueries");
      if (mode === "throw")
        invalidate.mockImplementation(() => {
          throw new Error("SYNTHETIC-INVALIDATION-THROW");
        });
      else invalidate.mockRejectedValue(new Error("SYNTHETIC-INVALIDATION-REJECT"));
      await settle(() => {
        emit();
      });
      expect(state.toast).toHaveBeenCalledTimes(1);
      expect(invalidate).toHaveBeenCalledTimes(1);
      expect(open().location.href).toBe("/synthetic/notification");
    },
  );

  it("retires an Open and its exact channel when invalidation synchronously unmounts the listener", () => {
    const view = show();
    const source = channel();
    const invalidate = vi.spyOn(view.client, "invalidateQueries").mockImplementation(() => {
      view.unmount();
      return Promise.resolve();
    });
    act(() => {
      emit();
    });
    const record = toastRecord();
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["user-notifications", "account-a"] });
    expect(state.dismiss).toHaveBeenCalledWith(record.options.id);
    expect(state.remove).toHaveBeenCalledWith(source);
    expect(open(action(record)).event.preventDefault).toHaveBeenCalled();
  });

  it("retires every ticket and callback before the first external dismiss can reenter cleanup", () => {
    const view = show();
    const receive = callback();
    act(() => {
      emit(row("one"));
      emit(row("two"));
    });
    const records = [...state.records];
    const invalidate = vi.spyOn(view.client, "invalidateQueries");
    const getter = vi.fn(() => {
      throw new Error("CLEANUP-PRIVATE-PAYLOAD");
    });
    const payload = Object.defineProperty({}, "new", { get: getter });
    state.dismiss.mockImplementation(() => {
      receive(payload);
      for (const record of records)
        expect(open(action(record)).event.preventDefault).toHaveBeenCalled();
    });
    view.unmount();
    expect(getter).not.toHaveBeenCalled();
    expect(invalidate).not.toHaveBeenCalled();
    expect(state.toast).toHaveBeenCalledTimes(2);
    expect(state.dismiss.mock.calls).toEqual(records.map((record) => [record.options.id]));
    expect(state.remove).toHaveBeenCalledTimes(1);
  });

  it("continues retiring other owned IDs/channel after one dismiss throws without global dismissal or retry", () => {
    const view = show();
    act(() => {
      emit(row("one"));
      emit(row("two"));
    });
    const records = [...state.records];
    state.dismiss.mockImplementationOnce(() => {
      throw new Error("SYNTHETIC-DISMISS-ERROR");
    });
    view.unmount();
    expect(state.dismiss.mock.calls).toEqual(records.map((record) => [record.options.id]));
    expect(state.remove).toHaveBeenCalledTimes(1);
    expect(
      records.every((record) => open(action(record)).event.preventDefault.mock.calls.length === 1),
    ).toBe(true);
  });

  it.each(["throw", "reject"] as const)(
    "keeps callbacks retired if exact-channel removal %s, with one attempt and no retry",
    async (mode) => {
      const view = show();
      const source = channel();
      const receive = callback(source);
      const getter = vi.fn(() => {
        throw new Error("REMOVAL-PRIVATE-PAYLOAD");
      });
      if (mode === "throw")
        state.remove.mockImplementation(() => {
          throw new Error("SYNTHETIC-REMOVE-THROW");
        });
      else state.remove.mockRejectedValue(new Error("SYNTHETIC-REMOVE-REJECT"));
      view.unmount();
      await settle(() => {
        receive(Object.defineProperty({}, "new", { get: getter }));
      });
      expect(getter).not.toHaveBeenCalled();
      expect(state.remove.mock.calls).toEqual([[source]]);
      expect(state.toast).not.toHaveBeenCalled();
    },
  );

  it.each(["factory", "on", "subscribe"] as const)(
    "contains %s setup failure without automatic resubscription and removes only a captured channel",
    async (phase) => {
      state.failSetup = phase;
      const view = show();
      const invalidate = vi.spyOn(view.client, "invalidateQueries");
      await settle();
      expect(state.factory).toHaveBeenCalledTimes(1);
      noEventEffects(invalidate);
      if (phase === "factory") expect(state.remove).not.toHaveBeenCalled();
      else {
        const source = channel();
        expect(state.remove.mock.calls).toEqual([[source]]);
        const getter = vi.fn(() => {
          throw new Error("SETUP-RETIRED-PAYLOAD");
        });
        act(() => {
          callback(source)(Object.defineProperty({}, "new", { get: getter }));
        });
        expect(getter).not.toHaveBeenCalled();
      }
      view.unmount();
      expect(state.remove).toHaveBeenCalledTimes(phase === "factory" ? 0 : 1);
    },
  );

  it("allocates unique topics across root StrictMode replay and keeps retired lease callbacks inert", async () => {
    const view = show(new QueryClient(), true);
    expect(state.channels.length).toBeGreaterThanOrEqual(2);
    const current = channel();
    expect(new Set(state.channels.map((source) => source.name)).size).toBe(state.channels.length);
    const getter = vi.fn(() => {
      throw new Error("STRICT-RETIRED-PRIVATE-PAYLOAD");
    });
    act(() => {
      for (const source of state.channels.filter((source) => source !== current))
        callback(source)(Object.defineProperty({}, "new", { get: getter }));
      emit();
    });
    expect(getter).not.toHaveBeenCalled();
    expect(state.toast).toHaveBeenCalledTimes(1);
    expect(open().location.href).toBe("/synthetic/notification");
    view.unmount();
    await settle();
    for (const source of state.channels)
      expect(state.remove.mock.calls.filter(([removed]) => removed === source)).toHaveLength(1);
  });
});
