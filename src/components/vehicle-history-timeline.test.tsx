import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { VehicleHistoryTimeline } from "./vehicle-history-timeline";
import type { VehicleHistoryEntry } from "@/lib/vehicle-history.functions";

type ReadOptions = { data: { vehicleId: string }; signal?: AbortSignal };
type ShareOptions = { data: { id: string; publicSummary: boolean } };
const state = vi.hoisted(() => ({
  userId: "account-a" as string | null,
  loading: false,
  read: vi.fn<(options: ReadOptions) => Promise<VehicleHistoryEntry[]>>(),
  share: vi.fn<(options: ShareOptions) => Promise<void>>(),
  toastError: vi.fn(),
}));
vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => ({
    user: state.userId ? { id: state.userId } : null,
    loading: state.loading,
  }),
}));
vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock("@/lib/vehicle-history.functions", () => ({
  getVehicleHistory: state.read,
  setVehicleHistoryVisibility: state.share,
}));
vi.mock("sonner", () => ({ toast: { error: state.toastError } }));

const accountA = "61000000-0000-4000-8000-000000000001";
const accountB = "61000000-0000-4000-8000-000000000002";
const vehicleA = "62000000-0000-4000-8000-000000000001";
const vehicleB = "62000000-0000-4000-8000-000000000002";
const eventA = "63000000-0000-4000-8000-000000000001";
const eventB = "63000000-0000-4000-8000-000000000002";
const shareLabel = "Share this history summary on public ride/passport";
const clients: QueryClient[] = [];

function entry(
  title = "PRIVATE-HISTORY-A",
  overrides: Partial<VehicleHistoryEntry> = {},
): VehicleHistoryEntry {
  return {
    id: eventA,
    occurred_at: "2026-10-15T09:00:00.000Z",
    event_type: "part_installation",
    title,
    summary: "PRIVATE-SUMMARY-A",
    odometer_km: 12345,
    verification_status: "customer_entered",
    public_summary_allowed: false,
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
function privateKey(account = accountA, vehicle = vehicleA) {
  return ["vehicle-history", account, vehicle] as const;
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
function show(options: { client?: QueryClient; vehicleId?: string; strict?: boolean } = {}) {
  const client = options.client ?? newClient();
  const view = (vehicleId = options.vehicleId ?? vehicleA) => {
    const content = (
      <QueryClientProvider client={client}>
        <VehicleHistoryTimeline vehicleId={vehicleId} />
      </QueryClientProvider>
    );
    return options.strict ? <StrictMode>{content}</StrictMode> : content;
  };
  return { ...render(view()), client, view };
}
function readRequest(index = 0) {
  const options = state.read.mock.calls[index]?.[0];
  if (!options?.signal) throw new Error("Missing synthetic history read signal.");
  return { data: options.data, signal: options.signal };
}
function rawChange(control: HTMLElement, checked: boolean) {
  const key = Object.getOwnPropertyNames(control).find((name) => name.startsWith("__reactProps$"));
  if (!key) throw new Error("Missing React source handler.");
  const props: unknown = Reflect.get(control, key);
  if (
    !props ||
    typeof props !== "object" ||
    !("onChange" in props) ||
    typeof props.onChange !== "function"
  )
    throw new Error("Missing React source handler.");
  const handler = props.onChange;
  return () => handler({ target: { checked } });
}
async function settle(work: () => void) {
  await act(async () => {
    work();
    await Promise.resolve();
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}
function expectNoPrivateRows() {
  expect(screen.queryByText("PRIVATE-HISTORY-A")).not.toBeInTheDocument();
  expect(screen.queryByText("PRIVATE-SUMMARY-A")).not.toBeInTheDocument();
  expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
}

beforeEach(() => {
  state.userId = accountA;
  state.loading = false;
  state.read.mockReset().mockResolvedValue([entry()]);
  state.share.mockReset().mockResolvedValue(undefined);
  state.toastError.mockReset();
});
afterEach(() => {
  cleanup();
  clients.splice(0).forEach((client) => client.clear());
  vi.restoreAllMocks();
});

// Real React/QueryClient with synthetic Auth, transport and notifications only.
// These tests do not establish API/RLS/native-role, write cancellation, durable
// outcomes, public visibility propagation or physical-device acceptance.
describe("private vehicle history read and sharing lifetimes", () => {
  it("uses account/vehicle keys, consumed signals and fresh-only options despite hostile defaults", async () => {
    state.read.mockResolvedValue([
      entry(),
      entry("Shop history", { id: eventB, verification_status: "business_attested" }),
      entry("Verified history", {
        id: "63000000-0000-4000-8000-000000000003",
        verification_status: "verified",
      }),
    ]);
    const { client } = show();
    await screen.findByText("PRIVATE-HISTORY-A");
    expect(readRequest().data).toEqual({ vehicleId: vehicleA });
    expect(readRequest().signal).toBeInstanceOf(AbortSignal);
    const query = client.getQueryCache().find({ queryKey: privateKey(), exact: true });
    expect(query).toBeDefined();
    expect(query!.options).toMatchObject({
      staleTime: 0,
      gcTime: 0,
      retry: false,
      refetchOnMount: "always",
    });
    expect(Reflect.get(query!.options, "placeholderData")).toBeUndefined();
    expect(client.getQueryData(["vehicle-history", vehicleA])).toBeUndefined();
    expect(screen.getByRole("heading", { name: "365 vehicle history" })).toBeVisible();
    expect(screen.getByText("Owner entered")).toBeVisible();
    expect(screen.getByText("Shop attested")).toBeVisible();
    expect(screen.getByText("365 verified")).toBeVisible();
    expect(screen.getAllByRole("checkbox", { name: shareLabel })).toHaveLength(3);
  });

  it("does not read or render while signed out or Auth is loading, including a retained user", () => {
    for (const [userId, loading] of [
      [null, false],
      [null, true],
      [accountA, true],
    ] as const) {
      state.userId = userId;
      state.loading = loading;
      const client = newClient();
      client.setQueryData(privateKey(), [entry()]);
      client.setQueryData(["vehicle-history", vehicleA], [entry()]);
      const rendered = show({ client });
      expect(rendered.container).toBeEmptyDOMElement();
      expect(state.read).not.toHaveBeenCalled();
      rendered.unmount();
    }
  });

  it("masks both unscoped and account-scoped prefilled rows until this mount finishes a fresh read", async () => {
    const pending = deferred<VehicleHistoryEntry[]>();
    state.read.mockReturnValue(pending.promise);
    const client = newClient();
    client.setQueryData(["vehicle-history", vehicleA], [entry()]);
    client.setQueryData(privateKey(), [entry()]);
    show({ client });
    expectNoPrivateRows();
    await waitFor(() => expect(state.read).toHaveBeenCalledTimes(1));
    await settle(() => pending.resolve([entry("Fresh history", { summary: "Fresh summary" })]));
    await screen.findByText("Fresh history");
    expect(screen.queryByText("PRIVATE-SUMMARY-A")).not.toBeInTheDocument();
  });

  it("hides loaded account A rows immediately when account B reads the same vehicle", async () => {
    const rendered = show();
    await screen.findByText("PRIVATE-HISTORY-A");
    const next = deferred<VehicleHistoryEntry[]>();
    state.read.mockReturnValueOnce(next.promise);
    state.userId = accountB;
    rendered.rerender(rendered.view());
    expectNoPrivateRows();
    await waitFor(() => expect(state.read).toHaveBeenCalledTimes(2));
    expect(rendered.client.getQueryState(privateKey(accountB))).toBeDefined();
    await settle(() => next.resolve([entry("B history", { summary: "B summary" })]));
    await screen.findByText("B history");
    expectNoPrivateRowsExceptCurrentCheckbox();
  });

  it("aborts an abandoned account read and cannot publish its late success over account B", async () => {
    const old = deferred<VehicleHistoryEntry[]>();
    state.read.mockReturnValueOnce(old.promise);
    const rendered = show();
    await waitFor(() => expect(state.read).toHaveBeenCalledTimes(1));
    const signal = readRequest().signal;
    state.userId = accountB;
    state.read.mockResolvedValueOnce([entry("B history", { summary: "B summary" })]);
    rendered.rerender(rendered.view());
    await screen.findByText("B history");
    expect(signal.aborted).toBe(true);
    await settle(() => old.resolve([entry()]));
    expect(screen.getByText("B history")).toBeVisible();
    expectNoPrivateRowsExceptCurrentCheckbox();
    expect(state.toastError).not.toHaveBeenCalled();
  });

  it("silences an abandoned account read rejection without replacing the current snapshot", async () => {
    const old = deferred<VehicleHistoryEntry[]>();
    state.read.mockReturnValueOnce(old.promise);
    const rendered = show();
    await waitFor(() => expect(state.read).toHaveBeenCalledTimes(1));
    state.userId = accountB;
    state.read.mockResolvedValueOnce([entry("B history", { summary: "B summary" })]);
    rendered.rerender(rendered.view());
    await screen.findByText("B history");
    await settle(() => old.reject(new Error("PRIVATE abandoned account diagnostic")));
    expect(screen.getByText("B history")).toBeVisible();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.queryByText("PRIVATE abandoned account diagnostic")).not.toBeInTheDocument();
    expect(state.toastError).not.toHaveBeenCalled();
  });

  it("cannot revive an old A read after A to B to A even though the account key returns", async () => {
    const oldA = deferred<VehicleHistoryEntry[]>();
    const oldB = deferred<VehicleHistoryEntry[]>();
    const newA = deferred<VehicleHistoryEntry[]>();
    state.read
      .mockReturnValueOnce(oldA.promise)
      .mockReturnValueOnce(oldB.promise)
      .mockReturnValueOnce(newA.promise);
    const rendered = show();
    await waitFor(() => expect(state.read).toHaveBeenCalledTimes(1));
    const firstSignal = readRequest().signal;
    state.userId = accountB;
    rendered.rerender(rendered.view());
    await waitFor(() => expect(state.read).toHaveBeenCalledTimes(2));
    const secondSignal = readRequest(1).signal;
    state.userId = accountA;
    rendered.rerender(rendered.view());
    await waitFor(() => expect(state.read).toHaveBeenCalledTimes(3));
    expect(firstSignal.aborted).toBe(true);
    expect(secondSignal.aborted).toBe(true);
    expect(readRequest(2).signal.aborted).toBe(false);
    await settle(() => {
      oldA.resolve([entry()]);
      oldB.resolve([entry("Old B history")]);
    });
    expectNoPrivateRows();
    await settle(() => newA.resolve([entry("Fresh A history", { summary: "Fresh A summary" })]));
    await screen.findByText("Fresh A history");
    expectNoPrivateRowsExceptCurrentCheckbox();
  });

  it("keeps vehicle reads separate and ignores a previous vehicle's late result", async () => {
    const old = deferred<VehicleHistoryEntry[]>();
    const next = deferred<VehicleHistoryEntry[]>();
    state.read.mockReturnValueOnce(old.promise).mockReturnValueOnce(next.promise);
    const rendered = show();
    await waitFor(() => expect(state.read).toHaveBeenCalledTimes(1));
    const signal = readRequest().signal;
    rendered.rerender(rendered.view(vehicleB));
    await waitFor(() => expect(state.read).toHaveBeenCalledTimes(2));
    expect(readRequest(1).data).toEqual({ vehicleId: vehicleB });
    expect(signal.aborted).toBe(true);
    await settle(() => old.resolve([entry()]));
    expectNoPrivateRows();
    await settle(() =>
      next.resolve([entry("Other vehicle history", { summary: "Other summary" })]),
    );
    await screen.findByText("Other vehicle history");
    expectNoPrivateRowsExceptCurrentCheckbox();
  });

  it("tears down loaded history during Auth loading and requires a fresh read when loading ends", async () => {
    const rendered = show();
    await screen.findByText("PRIVATE-HISTORY-A");
    state.loading = true;
    rendered.rerender(rendered.view());
    expect(rendered.container).toBeEmptyDOMElement();
    const fresh = deferred<VehicleHistoryEntry[]>();
    state.read.mockReturnValueOnce(fresh.promise);
    state.loading = false;
    rendered.rerender(rendered.view());
    expectNoPrivateRows();
    await waitFor(() => expect(state.read).toHaveBeenCalledTimes(2));
    await settle(() =>
      fresh.resolve([entry("Rechecked history", { summary: "Rechecked summary" })]),
    );
    await screen.findByText("Rechecked history");
    expectNoPrivateRowsExceptCurrentCheckbox();
  });

  it("removes loaded private rows on sign-out and does not start a signed-out read", async () => {
    const rendered = show();
    await screen.findByText("PRIVATE-HISTORY-A");
    const calls = state.read.mock.calls.length;
    state.userId = null;
    rendered.rerender(rendered.view());
    expect(rendered.container).toBeEmptyDOMElement();
    expect(state.read).toHaveBeenCalledTimes(calls);
    await waitFor(() => expect(rendered.client.getQueryState(privateKey())).toBeUndefined());
    expect(state.share).not.toHaveBeenCalled();
  });

  it("masks rows and sharing controls throughout an explicit refresh", async () => {
    const rendered = show();
    await screen.findByText("PRIVATE-HISTORY-A");
    const next = deferred<VehicleHistoryEntry[]>();
    state.read.mockReturnValueOnce(next.promise);
    fireEvent.click(screen.getByRole("button", { name: "Refresh history" }));
    await waitFor(expectNoPrivateRows);
    expect(state.read).toHaveBeenCalledTimes(2);
    await settle(() =>
      next.resolve([entry("Refreshed history", { summary: "Refreshed summary" })]),
    );
    await screen.findByText("Refreshed history");
    expect(readRequest(1).signal.aborted).toBe(false);
    expect(rendered.client.getQueryState(privateKey())?.fetchStatus).toBe("idle");
  });

  it("masks the exact cached snapshot immediately after invalidation without an automatic refetch", async () => {
    const rendered = show();
    await screen.findByText("PRIVATE-HISTORY-A");
    const staleControl = rawChange(screen.getByRole("checkbox", { name: shareLabel }), true);
    act(() => {
      void rendered.client.invalidateQueries({
        queryKey: privateKey(),
        exact: true,
        refetchType: "none",
      });
    });
    expectNoPrivateRows();
    act(staleControl);
    expect(state.share).not.toHaveBeenCalled();
    expect(state.read).toHaveBeenCalledTimes(1);
    const refresh = screen.getByRole("button", { name: "Refresh history" });
    expect(refresh).not.toBeDisabled();
    state.read.mockResolvedValueOnce([
      entry("Revalidated history", { summary: "Revalidated summary" }),
    ]);
    fireEvent.click(refresh);
    await screen.findByText("Revalidated history");
    expect(state.read).toHaveBeenCalledTimes(2);
  });

  it("hides old data after invalidation failure, reports a generic error and permits explicit retry", async () => {
    const rendered = show();
    await screen.findByText("PRIVATE-HISTORY-A");
    state.read.mockRejectedValueOnce(new Error("PRIVATE history backend diagnostic"));
    act(() => {
      void rendered.client.invalidateQueries({ queryKey: privateKey(), exact: true });
    });
    expect(await screen.findByRole("alert")).toHaveTextContent("Could not load vehicle history.");
    expectNoPrivateRows();
    expect(screen.queryByText("PRIVATE history backend diagnostic")).not.toBeInTheDocument();
    expect(screen.queryByText(/No history events yet/)).not.toBeInTheDocument();
    expect(state.read).toHaveBeenCalledTimes(2);
    state.read.mockResolvedValueOnce([entry("Retry history", { summary: "Retry summary" })]);
    fireEvent.click(screen.getByRole("button", { name: "Refresh history" }));
    await screen.findByText("Retry history");
    expect(state.read).toHaveBeenCalledTimes(3);
  });

  it("preserves the genuine empty-history copy without exposing sharing controls", async () => {
    state.read.mockResolvedValue([]);
    show();
    await screen.findByText(
      "No history events yet. Confirm a receipt or record an installation to begin.",
    );
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("sends the unchanged fresh sharing payload and retains the existing invalidation prefixes", async () => {
    const rendered = show();
    await screen.findByText("PRIVATE-HISTORY-A");
    const invalidate = vi.spyOn(rendered.client, "invalidateQueries");
    fireEvent.click(screen.getByRole("checkbox", { name: shareLabel }));
    await waitFor(() => expect(state.share).toHaveBeenCalledTimes(1));
    expect(state.share.mock.calls[0][0]).toEqual({ data: { id: eventA, publicSummary: true } });
    await waitFor(() => {
      expect(invalidate).toHaveBeenCalledWith({ queryKey: ["vehicle-history"] });
      expect(invalidate).toHaveBeenCalledWith({ queryKey: ["vehicle-receipts"] });
    });
    expect(state.toastError).not.toHaveBeenCalled();
  });

  it("allows only one sharing request, including a raw handler call that bypasses disabled DOM controls", async () => {
    state.read.mockResolvedValue([entry(), entry("Second event", { id: eventB })]);
    const pending = deferred<void>();
    state.share.mockReturnValueOnce(pending.promise);
    show();
    await screen.findByText("PRIVATE-HISTORY-A");
    const controls = screen.getAllByRole("checkbox", { name: shareLabel });
    const repeated = rawChange(controls[0], false);
    const other = rawChange(controls[1], true);
    fireEvent.click(controls[0]);
    expect(state.share).toHaveBeenCalledTimes(1);
    controls.forEach((control) => expect(control).toBeDisabled());
    act(repeated);
    act(other);
    expect(state.share).toHaveBeenCalledTimes(1);
    await settle(() => pending.resolve());
    await waitFor(() =>
      screen.getAllByRole("checkbox").forEach((control) => expect(control).not.toBeDisabled()),
    );
  });

  it("silences old sharing success after an account switch without unlocking or invalidating the new request", async () => {
    const old = deferred<void>();
    const current = deferred<void>();
    state.share.mockReturnValueOnce(old.promise).mockReturnValueOnce(current.promise);
    const rendered = show();
    await screen.findByText("PRIVATE-HISTORY-A");
    fireEvent.click(screen.getByRole("checkbox", { name: shareLabel }));
    state.userId = accountB;
    state.read.mockResolvedValueOnce([entry("B history", { id: eventB, summary: "B summary" })]);
    rendered.rerender(rendered.view());
    await screen.findByText("B history");
    fireEvent.click(screen.getByRole("checkbox", { name: shareLabel }));
    expect(state.share).toHaveBeenCalledTimes(2);
    const invalidate = vi.spyOn(rendered.client, "invalidateQueries");
    await settle(() => old.resolve());
    expect(screen.getByRole("checkbox", { name: shareLabel })).toBeDisabled();
    expect(invalidate).not.toHaveBeenCalled();
    expect(state.toastError).not.toHaveBeenCalled();
    await settle(() => current.resolve());
    await waitFor(() => expect(invalidate).toHaveBeenCalledWith({ queryKey: ["vehicle-history"] }));
  });

  it("suppresses late sharing failures after unmount without toast or cache invalidation", async () => {
    const pending = deferred<void>();
    state.share.mockReturnValueOnce(pending.promise);
    const rendered = show();
    await screen.findByText("PRIVATE-HISTORY-A");
    fireEvent.click(screen.getByRole("checkbox", { name: shareLabel }));
    const invalidate = vi.spyOn(rendered.client, "invalidateQueries");
    rendered.unmount();
    await settle(() => pending.reject(new Error("PRIVATE abandoned sharing diagnostic")));
    expect(state.toastError).not.toHaveBeenCalled();
    expect(invalidate).not.toHaveBeenCalled();
  });

  it("reports only a generic current sharing failure and releases the current single-flight lock", async () => {
    const pending = deferred<void>();
    state.share.mockReturnValueOnce(pending.promise);
    show();
    await screen.findByText("PRIVATE-HISTORY-A");
    fireEvent.click(screen.getByRole("checkbox", { name: shareLabel }));
    expect(screen.getByRole("checkbox", { name: shareLabel })).toBeDisabled();
    await settle(() => pending.reject(new Error("PRIVATE sharing backend diagnostic")));
    await waitFor(() =>
      expect(state.toastError).toHaveBeenCalledWith("Could not update history sharing."),
    );
    expect(state.toastError).toHaveBeenCalledTimes(1);
    expect(screen.queryByText("PRIVATE sharing backend diagnostic")).not.toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: shareLabel })).not.toBeDisabled();
    expect(state.share).toHaveBeenCalledTimes(1);
  });

  it("keeps a genuinely current sharing request usable after StrictMode effect replay", async () => {
    const pending = deferred<void>();
    state.share.mockReturnValueOnce(pending.promise);
    const rendered = show({ strict: true });
    await screen.findByText("PRIVATE-HISTORY-A");
    const invalidate = vi.spyOn(rendered.client, "invalidateQueries");
    fireEvent.click(screen.getByRole("checkbox", { name: shareLabel }));
    expect(state.share).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("checkbox", { name: shareLabel })).toBeDisabled();
    await settle(() => pending.resolve());
    await waitFor(() => expect(invalidate).toHaveBeenCalledWith({ queryKey: ["vehicle-history"] }));
    expect(state.toastError).not.toHaveBeenCalled();
  });
});

function expectNoPrivateRowsExceptCurrentCheckbox() {
  expect(screen.queryByText("PRIVATE-HISTORY-A")).not.toBeInTheDocument();
  expect(screen.queryByText("PRIVATE-SUMMARY-A")).not.toBeInTheDocument();
}
