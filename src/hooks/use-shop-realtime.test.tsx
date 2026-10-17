import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useShopRealtime } from "./use-shop-realtime";

type Registration = {
  event: string;
  filter: { event: string; schema: string; table: string };
  callback: () => void;
};
type RealtimeChannel = {
  name: string;
  registrations: Registration[];
  on: ReturnType<typeof vi.fn>;
  subscribe: ReturnType<typeof vi.fn>;
};
type Scope = { id: string; invalidate: () => void };
const state = vi.hoisted(() => ({
  channel: vi.fn<(name: string) => RealtimeChannel>(),
  removeChannel: vi.fn<(channel: RealtimeChannel) => void>(),
  client: { invalidateQueries: vi.fn<(options: { queryKey: string[] }) => void>() },
}));
vi.mock("@tanstack/react-query", () => ({ useQueryClient: () => state.client }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { channel: state.channel, removeChannel: state.removeChannel },
}));

// Real hook/React effects with synthetic realtime callbacks and a QueryClient
// boundary only. No hosted subscription, server filtering, native Auth, role,
// tenant, database visibility, connection recovery or write-cancellation proof.
const defaultTables = [
  "work_orders",
  "invoices",
  "expenses",
  "inventory_items",
  "customer_communications",
  "technician_schedules",
  "customer_reminders",
  "customer_segments",
  "customer_segment_assignments",
  "service_reminders",
  "customer_loyalty",
  "discount_codes",
  "shift_templates",
  "shift_swap_requests",
  "stock_alerts",
  "service_automation_rules",
  "staff_certificates",
  "staff_certificate_types",
  "employee_leave_balances",
  "leave_types",
  "leave_requests",
  "journal_entries",
  "journal_entry_lines",
  "chart_of_accounts",
];
const channels: RealtimeChannel[] = [];

function makeChannel(name: string): RealtimeChannel {
  const channel: RealtimeChannel = {
    name,
    registrations: [],
    on: vi.fn(),
    subscribe: vi.fn(),
  };
  channel.on.mockImplementation(
    (event: string, filter: Registration["filter"], callback: () => void) => {
      channel.registrations.push({ event, filter, callback });
      return channel;
    },
  );
  channel.subscribe.mockReturnValue(channel);
  channels.push(channel);
  return channel;
}

function emit(channel: RealtimeChannel) {
  act(() => {
    for (const registration of channel.registrations) registration.callback();
  });
}

function expectRegistration(channel: RealtimeChannel, tables: string[]) {
  expect(channel.registrations.map(({ event, filter }) => ({ event, filter }))).toEqual(
    tables.map((table) => ({
      event: "postgres_changes",
      filter: { event: "*", schema: "shop_manager", table },
    })),
  );
  expect(channel.on).toHaveBeenCalledTimes(tables.length);
  expect(channel.subscribe).toHaveBeenCalledTimes(1);
  expect(channel.subscribe).toHaveBeenCalledWith();
}

beforeEach(() => {
  channels.length = 0;
  state.channel.mockReset();
  state.channel.mockImplementation(makeChannel);
  state.removeChannel.mockReset();
  state.client.invalidateQueries.mockReset();
});
afterEach(() => cleanup());

describe("useShopRealtime retained default subscription", () => {
  it("retains all24 tables, wildcard events, schema and the existing default channel", () => {
    renderHook(() => useShopRealtime());
    expect(defaultTables).toHaveLength(24);
    expect(state.channel).toHaveBeenCalledExactlyOnceWith("shop-manager-live");
    expectRegistration(channels[0], defaultTables);
    expect(state.client.invalidateQueries).not.toHaveBeenCalled();
  });

  it("retains both table-prefix and dashboard-prefix invalidations for every default table", () => {
    renderHook(() => useShopRealtime());
    emit(channels[0]);
    expect(state.client.invalidateQueries.mock.calls.map(([options]) => options)).toEqual(
      defaultTables.flatMap((table) => [
        { queryKey: ["shop-manager", table] },
        { queryKey: ["shop-manager", "dashboard"] },
      ]),
    );
  });

  it("preserves custom table order and the existing two prefix invalidations", () => {
    renderHook(() => useShopRealtime(["customers", "work_orders"]));
    expectRegistration(channels[0], ["customers", "work_orders"]);
    emit(channels[0]);
    expect(state.client.invalidateQueries.mock.calls.map(([options]) => options)).toEqual([
      { queryKey: ["shop-manager", "customers"] },
      { queryKey: ["shop-manager", "dashboard"] },
      { queryKey: ["shop-manager", "work_orders"] },
      { queryKey: ["shop-manager", "dashboard"] },
    ]);
  });

  it("uses the joined table values rather than an equivalent array's identity", () => {
    const view = renderHook(({ tables }) => useShopRealtime(tables), {
      initialProps: { tables: ["work_orders", "invoices"] },
    });
    view.rerender({ tables: ["work_orders", "invoices"] });
    expect(state.channel).toHaveBeenCalledTimes(1);
    expect(state.removeChannel).not.toHaveBeenCalled();
    emit(channels[0]);
    expect(state.client.invalidateQueries).toHaveBeenCalledTimes(4);
  });

  it("retires callbacks and removes the exact old channel when the table list changes", () => {
    const view = renderHook(({ tables }) => useShopRealtime(tables), {
      initialProps: { tables: ["work_orders"] },
    });
    const old = channels[0];
    view.rerender({ tables: ["invoices", "expenses"] });
    expect(state.removeChannel).toHaveBeenCalledExactlyOnceWith(old);
    expectRegistration(channels[1], ["invoices", "expenses"]);
    emit(old);
    expect(state.client.invalidateQueries).not.toHaveBeenCalled();
    emit(channels[1]);
    expect(state.client.invalidateQueries).toHaveBeenCalledTimes(4);
  });

  it("removes the default channel on unmount and ignores every retained callback", () => {
    const view = renderHook(() => useShopRealtime());
    const old = channels[0];
    view.unmount();
    expect(state.removeChannel).toHaveBeenCalledExactlyOnceWith(old);
    emit(old);
    expect(state.client.invalidateQueries).not.toHaveBeenCalled();
  });

  it("retains subscribe and cleanup behavior for an explicitly empty table list", () => {
    const view = renderHook(() => useShopRealtime([]));
    expectRegistration(channels[0], []);
    view.unmount();
    expect(state.removeChannel).toHaveBeenCalledExactlyOnceWith(channels[0]);
    expect(state.client.invalidateQueries).not.toHaveBeenCalled();
  });
});

describe("useShopRealtime optional current-home scope", () => {
  it("names the scoped channel without changing the24 underlying table registrations", () => {
    const scope: Scope = { id: "account-a", invalidate: vi.fn() };
    renderHook(() => useShopRealtime(undefined, scope));
    expect(state.channel).toHaveBeenCalledExactlyOnceWith("shop-manager-home:account-a");
    expectRegistration(channels[0], defaultTables);
    expect(scope.invalidate).not.toHaveBeenCalled();
    expect(state.client.invalidateQueries).not.toHaveBeenCalled();
  });

  it("calls only the supplied invalidation function for every scoped event", () => {
    const scope: Scope = { id: "account-a", invalidate: vi.fn() };
    renderHook(() => useShopRealtime(undefined, scope));
    emit(channels[0]);
    expect(scope.invalidate).toHaveBeenCalledTimes(24);
    expect(scope.invalidate).toHaveBeenCalledWith();
    expect(state.client.invalidateQueries).not.toHaveBeenCalled();
  });

  it("does not call either invalidation path after the scoped channel unmounts", () => {
    const scope: Scope = { id: "account-a", invalidate: vi.fn() };
    const view = renderHook(() => useShopRealtime(undefined, scope));
    const old = channels[0];
    view.unmount();
    expect(state.removeChannel).toHaveBeenCalledExactlyOnceWith(old);
    emit(old);
    expect(scope.invalidate).not.toHaveBeenCalled();
    expect(state.client.invalidateQueries).not.toHaveBeenCalled();
  });

  it("retires an old callback when a same-id scope object is replaced", () => {
    const oldScope: Scope = { id: "account-a", invalidate: vi.fn() };
    const newScope: Scope = { id: "account-a", invalidate: vi.fn() };
    const view = renderHook(({ scope }) => useShopRealtime(["work_orders"], scope), {
      initialProps: { scope: oldScope },
    });
    view.rerender({ scope: newScope });
    expect(state.channel.mock.calls).toEqual([
      ["shop-manager-home:account-a"],
      ["shop-manager-home:account-a"],
    ]);
    expect(state.removeChannel).toHaveBeenCalledExactlyOnceWith(channels[0]);
    emit(channels[0]);
    expect(oldScope.invalidate).not.toHaveBeenCalled();
    emit(channels[1]);
    expect(newScope.invalidate).toHaveBeenCalledTimes(1);
    expect(state.client.invalidateQueries).not.toHaveBeenCalled();
  });

  it("does not revive first-A or B callbacks after an A-B-A scope transition", () => {
    const scopeA: Scope = { id: "account-a", invalidate: vi.fn() };
    const scopeB: Scope = { id: "account-b", invalidate: vi.fn() };
    const view = renderHook(({ scope }) => useShopRealtime(["work_orders"], scope), {
      initialProps: { scope: scopeA },
    });
    view.rerender({ scope: scopeB });
    view.rerender({ scope: scopeA });
    expect(state.channel.mock.calls).toEqual([
      ["shop-manager-home:account-a"],
      ["shop-manager-home:account-b"],
      ["shop-manager-home:account-a"],
    ]);
    expect(state.removeChannel.mock.calls.map(([channel]) => channel)).toEqual([
      channels[0],
      channels[1],
    ]);
    emit(channels[0]);
    emit(channels[1]);
    expect(scopeA.invalidate).not.toHaveBeenCalled();
    expect(scopeB.invalidate).not.toHaveBeenCalled();
    emit(channels[2]);
    expect(scopeA.invalidate).toHaveBeenCalledTimes(1);
    expect(state.client.invalidateQueries).not.toHaveBeenCalled();
  });

  it("retires scoped callbacks on a table dependency change without broad invalidation", () => {
    const scope: Scope = { id: "account-a", invalidate: vi.fn() };
    const view = renderHook(({ tables }) => useShopRealtime(tables, scope), {
      initialProps: { tables: ["work_orders"] },
    });
    view.rerender({ tables: ["invoices", "customers"] });
    expect(state.removeChannel).toHaveBeenCalledExactlyOnceWith(channels[0]);
    expectRegistration(channels[1], ["invoices", "customers"]);
    emit(channels[0]);
    expect(scope.invalidate).not.toHaveBeenCalled();
    emit(channels[1]);
    expect(scope.invalidate).toHaveBeenCalledTimes(2);
    expect(state.client.invalidateQueries).not.toHaveBeenCalled();
  });

  it("can switch from scoped to retained default behavior without reviving scoped callbacks", () => {
    const scope: Scope = { id: "account-a", invalidate: vi.fn() };
    const view = renderHook(({ scope: current }) => useShopRealtime(["invoices"], current), {
      initialProps: { scope: scope as Scope | undefined },
    });
    view.rerender({ scope: undefined });
    expect(channels[1].name).toBe("shop-manager-live");
    expect(state.removeChannel).toHaveBeenCalledExactlyOnceWith(channels[0]);
    emit(channels[0]);
    expect(scope.invalidate).not.toHaveBeenCalled();
    emit(channels[1]);
    expect(state.client.invalidateQueries.mock.calls.map(([options]) => options)).toEqual([
      { queryKey: ["shop-manager", "invoices"] },
      { queryKey: ["shop-manager", "dashboard"] },
    ]);
  });

  it("can switch from default to scoped behavior without reviving broad invalidations", () => {
    const scope: Scope = { id: "account-a", invalidate: vi.fn() };
    const view = renderHook(({ scope: current }) => useShopRealtime(["invoices"], current), {
      initialProps: { scope: undefined as Scope | undefined },
    });
    view.rerender({ scope });
    expect(channels[1].name).toBe("shop-manager-home:account-a");
    expect(state.removeChannel).toHaveBeenCalledExactlyOnceWith(channels[0]);
    emit(channels[0]);
    expect(state.client.invalidateQueries).not.toHaveBeenCalled();
    emit(channels[1]);
    expect(scope.invalidate).toHaveBeenCalledTimes(1);
    expect(state.client.invalidateQueries).not.toHaveBeenCalled();
  });
});

describe("useShopRealtime StrictMode effect replay", () => {
  it("retires the replayed default effect while retaining the live channel and final cleanup", () => {
    const view = renderHook(() => useShopRealtime(["work_orders"]), { reactStrictMode: true });
    expect(channels).toHaveLength(2);
    expect(state.removeChannel).toHaveBeenCalledExactlyOnceWith(channels[0]);
    emit(channels[0]);
    expect(state.client.invalidateQueries).not.toHaveBeenCalled();
    emit(channels[1]);
    expect(state.client.invalidateQueries).toHaveBeenCalledTimes(2);
    state.client.invalidateQueries.mockClear();
    view.unmount();
    expect(state.removeChannel.mock.calls.map(([channel]) => channel)).toEqual(channels);
    emit(channels[0]);
    emit(channels[1]);
    expect(state.client.invalidateQueries).not.toHaveBeenCalled();
  });

  it("retires the replayed scoped effect without broad invalidation or late callback feedback", () => {
    const scope: Scope = { id: "account-a", invalidate: vi.fn() };
    const view = renderHook(() => useShopRealtime(["work_orders"], scope), {
      reactStrictMode: true,
    });
    expect(channels).toHaveLength(2);
    expect(state.removeChannel).toHaveBeenCalledExactlyOnceWith(channels[0]);
    emit(channels[0]);
    expect(scope.invalidate).not.toHaveBeenCalled();
    emit(channels[1]);
    expect(scope.invalidate).toHaveBeenCalledTimes(1);
    view.unmount();
    expect(state.removeChannel.mock.calls.map(([channel]) => channel)).toEqual(channels);
    emit(channels[0]);
    emit(channels[1]);
    expect(scope.invalidate).toHaveBeenCalledTimes(1);
    expect(state.client.invalidateQueries).not.toHaveBeenCalled();
  });
});
