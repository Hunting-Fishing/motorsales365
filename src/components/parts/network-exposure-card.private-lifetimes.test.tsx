import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { NetworkExposureCard } from "./network-exposure-card";
import type {
  NetworkExposureAuditRow,
  NetworkExposureState,
  NetworkExposureStatus,
} from "@/lib/network-stock.functions";

type ReadOptions = { data: { businessId: string }; signal?: AbortSignal };
type WriteOptions = { data: { businessId: string; expose: boolean } };
type WriteResult = { status: NetworkExposureStatus; expose: boolean };
const state = vi.hoisted(() => ({
  userId: "account-a" as string | null,
  loading: false,
  read: vi.fn<(options: ReadOptions) => Promise<NetworkExposureState>>(),
  audit: vi.fn<(options: ReadOptions) => Promise<NetworkExposureAuditRow[]>>(),
  write: vi.fn<(options: WriteOptions) => Promise<WriteResult>>(),
  success: vi.fn(),
  error: vi.fn(),
}));
vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => ({ user: state.userId ? { id: state.userId } : null, loading: state.loading }),
}));
vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock("@/lib/network-stock.functions", () => ({
  getBusinessNetworkExposure: state.read,
  listNetworkExposureAudit: state.audit,
  setBusinessNetworkExposure: state.write,
}));
vi.mock("sonner", () => ({ toast: { success: state.success, error: state.error } }));

const accountA = "71000000-0000-4000-8000-000000000001";
const accountB = "71000000-0000-4000-8000-000000000002";
const businessA = "72000000-0000-4000-8000-000000000001";
const businessB = "72000000-0000-4000-8000-000000000002";
const switchName = "Toggle network stock sharing";
const clients: QueryClient[] = [];

function exposure(overrides: Partial<NetworkExposureState> = {}): NetworkExposureState {
  return {
    expose: false,
    status: "revoked",
    requested_at: "2026-10-15T08:00:00.000Z",
    reviewed_at: "2026-10-15T09:00:00.000Z",
    review_note: "PRIVATE-REVIEW-A",
    ...overrides,
  };
}
function auditRow(overrides: Partial<NetworkExposureAuditRow> = {}): NetworkExposureAuditRow {
  return {
    id: "73000000-0000-4000-8000-000000000001",
    business_id: businessA,
    actor_id: accountA,
    action: "revoked",
    previous_status: "approved",
    new_status: "revoked",
    previous_expose: true,
    new_expose: false,
    note: "PRIVATE-AUDIT-A",
    created_at: "2026-10-15T09:00:00.000Z",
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
function exposureKey(account = accountA, business = businessA) {
  return ["business-exposure", business, account] as const;
}
function auditKey(account = accountA, business = businessA) {
  return ["business-exposure-audit", business, account] as const;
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
function show(options: { client?: QueryClient; businessId?: string; strict?: boolean } = {}) {
  const client = options.client ?? newClient();
  const view = (businessId = options.businessId ?? businessA) => {
    const content = (
      <QueryClientProvider client={client}>
        <NetworkExposureCard businessId={businessId} />
      </QueryClientProvider>
    );
    return options.strict ? <StrictMode>{content}</StrictMode> : content;
  };
  return { ...render(view()), view, client };
}
function readRequest(kind: "read" | "audit", index = 0) {
  const options = state[kind].mock.calls[index]?.[0];
  if (!options?.signal) throw new Error("Missing synthetic private read signal.");
  return { data: options.data, signal: options.signal };
}
function rawSwitchClick(control: HTMLElement) {
  const key = Object.getOwnPropertyNames(control).find((name) => name.startsWith("__reactProps$"));
  if (!key) throw new Error("Missing React source handler.");
  const props: unknown = Reflect.get(control, key);
  if (
    !props ||
    typeof props !== "object" ||
    !("onClick" in props) ||
    typeof props.onClick !== "function"
  )
    throw new Error("Missing React source handler.");
  const handler = props.onClick;
  return () =>
    handler({
      target: control,
      currentTarget: control,
      defaultPrevented: false,
      isPropagationStopped: () => false,
      stopPropagation: () => undefined,
    });
}
async function settle(work: () => void) {
  await act(async () => {
    work();
    await Promise.resolve();
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}
function expectNoOldNotes() {
  expect(screen.queryByText(/PRIVATE-REVIEW-A/)).not.toBeInTheDocument();
  expect(screen.queryByText("PRIVATE-AUDIT-A")).not.toBeInTheDocument();
}
async function openAudit() {
  fireEvent.click(screen.getByRole("button", { name: "View audit history" }));
  await screen.findByText("PRIVATE-AUDIT-A");
}

beforeEach(() => {
  state.userId = accountA;
  state.loading = false;
  state.read.mockReset().mockResolvedValue(exposure());
  state.audit.mockReset().mockResolvedValue([auditRow()]);
  state.write.mockReset().mockResolvedValue({ status: "pending", expose: true });
  state.success.mockReset();
  state.error.mockReset();
});
afterEach(() => {
  cleanup();
  clients.splice(0).forEach((client) => client.clear());
  vi.restoreAllMocks();
});

// Real primitives, React and QueryClient; synthetic Auth/server-function results
// and notification sinks only. No server membership/consent/RLS/approval, durable
// write outcome, cancellation, live stock exposure or device acceptance proof.
describe("network exposure private account and business lifetimes", () => {
  it("uses business-prefix/account keys and explicit private options with consumed read signals", async () => {
    const rendered = show({ strict: true });
    await screen.findByText(/PRIVATE-REVIEW-A/);
    expect(state.audit).not.toHaveBeenCalled();
    expect(readRequest("read").data).toEqual({ businessId: businessA });
    expect(readRequest("read").signal).toBeInstanceOf(AbortSignal);
    const query = rendered.client.getQueryCache().find({ queryKey: exposureKey(), exact: true });
    expect(query?.options).toMatchObject({
      staleTime: 0,
      gcTime: 0,
      refetchOnMount: "always",
      retry: false,
      structuralSharing: false,
    });
    expect(Reflect.get(query!.options, "placeholderData")).toBeUndefined();
    expect(rendered.client.getQueryData(["business-exposure", businessA])).toBeUndefined();
    expect(screen.getByRole("switch", { name: switchName })).not.toBeChecked();
    await openAudit();
    expect(readRequest("audit").data).toEqual({ businessId: businessA });
    expect(readRequest("audit").signal).toBeInstanceOf(AbortSignal);
    expect(
      rendered.client.getQueryCache().find({ queryKey: auditKey(), exact: true })?.options,
    ).toMatchObject({
      staleTime: 0,
      gcTime: 0,
      retry: false,
      refetchOnMount: "always",
      structuralSharing: false,
    });
  });

  it("does not render or fetch for signed-out or Auth-loading states even with seeded private caches", () => {
    for (const [userId, loading] of [
      [null, false],
      [null, true],
      [accountA, true],
    ] as const) {
      state.userId = userId;
      state.loading = loading;
      const client = newClient();
      client.setQueryData(exposureKey(), exposure());
      client.setQueryData(auditKey(), [auditRow()]);
      client.setQueryData(["business-exposure", businessA], exposure());
      const rendered = show({ client });
      expect(rendered.container).toBeEmptyDOMElement();
      expect(state.read).not.toHaveBeenCalled();
      expect(state.audit).not.toHaveBeenCalled();
      expect(state.write).not.toHaveBeenCalled();
      rendered.unmount();
    }
  });

  it("masks seeded current and unscoped exposure notes and controls until its own fresh read completes", async () => {
    const pending = deferred<NetworkExposureState>();
    state.read.mockReturnValueOnce(pending.promise);
    const client = newClient();
    client.setQueryData(exposureKey(), exposure());
    client.setQueryData(["business-exposure", businessA], exposure());
    show({ client });
    expectNoOldNotes();
    expect(screen.queryByRole("switch")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "View audit history" })).toBeDisabled();
    await settle(() => pending.resolve(exposure({ review_note: "Fresh review note" })));
    await screen.findByText(/Fresh review note/);
    expectNoOldNotes();
    expect(screen.getByRole("switch", { name: switchName })).toBeEnabled();
  });

  it("masks prefilled audit notes until the opened audit reader completes a fresh read", async () => {
    const pending = deferred<NetworkExposureAuditRow[]>();
    state.audit.mockReturnValueOnce(pending.promise);
    const client = newClient();
    client.setQueryData(auditKey(), [auditRow()]);
    client.setQueryData(["business-exposure-audit", businessA], [auditRow()]);
    show({ client });
    await screen.findByText(/PRIVATE-REVIEW-A/);
    fireEvent.click(screen.getByRole("button", { name: "View audit history" }));
    expect(screen.queryByText("PRIVATE-AUDIT-A")).not.toBeInTheDocument();
    await waitFor(() => expect(state.audit).toHaveBeenCalledTimes(1));
    await settle(() => pending.resolve([]));
    await screen.findByText("No activity yet.");
    expect(screen.queryByText("PRIVATE-AUDIT-A")).not.toBeInTheDocument();
  });

  it("removes loaded account A notes and resets the audit panel when account B reads the same business", async () => {
    const rendered = show();
    await screen.findByText(/PRIVATE-REVIEW-A/);
    await openAudit();
    const next = deferred<NetworkExposureState>();
    state.read.mockReturnValueOnce(next.promise);
    state.userId = accountB;
    rendered.rerender(rendered.view());
    expectNoOldNotes();
    expect(screen.queryByRole("switch")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "View audit history" })).toBeDisabled();
    await waitFor(() => expect(state.read).toHaveBeenCalledTimes(2));
    expect(rendered.client.getQueryState(exposureKey(accountB))).toBeDefined();
    await settle(() => next.resolve(exposure({ review_note: "B review note" })));
    await screen.findByText(/B review note/);
    expectNoOldNotes();
    expect(state.audit).toHaveBeenCalledTimes(1);
  });

  it("aborts the previous business read and ignores its late private response", async () => {
    const old = deferred<NetworkExposureState>();
    const current = deferred<NetworkExposureState>();
    state.read.mockReturnValueOnce(old.promise).mockReturnValueOnce(current.promise);
    const rendered = show();
    await waitFor(() => expect(state.read).toHaveBeenCalledTimes(1));
    const signal = readRequest("read").signal;
    rendered.rerender(rendered.view(businessB));
    await waitFor(() => expect(state.read).toHaveBeenCalledTimes(2));
    expect(readRequest("read", 1).data).toEqual({ businessId: businessB });
    expect(signal.aborted).toBe(true);
    await settle(() => old.resolve(exposure()));
    expectNoOldNotes();
    await settle(() => current.resolve(exposure({ review_note: "Other business note" })));
    await screen.findByText(/Other business note/);
    expectNoOldNotes();
  });

  it("cannot revive an old exposure response after A to B to A", async () => {
    const oldA = deferred<NetworkExposureState>();
    const oldB = deferred<NetworkExposureState>();
    const newA = deferred<NetworkExposureState>();
    state.read
      .mockReturnValueOnce(oldA.promise)
      .mockReturnValueOnce(oldB.promise)
      .mockReturnValueOnce(newA.promise);
    const rendered = show();
    await waitFor(() => expect(state.read).toHaveBeenCalledTimes(1));
    const signalA = readRequest("read").signal;
    state.userId = accountB;
    rendered.rerender(rendered.view());
    await waitFor(() => expect(state.read).toHaveBeenCalledTimes(2));
    const signalB = readRequest("read", 1).signal;
    state.userId = accountA;
    rendered.rerender(rendered.view());
    await waitFor(() => expect(state.read).toHaveBeenCalledTimes(3));
    expect(signalA.aborted).toBe(true);
    expect(signalB.aborted).toBe(true);
    await settle(() => {
      oldA.resolve(exposure());
      oldB.reject(new Error("PRIVATE abandoned exposure diagnostic"));
    });
    expectNoOldNotes();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    await settle(() => newA.resolve(exposure({ review_note: "Current A review" })));
    await screen.findByText(/Current A review/);
    expectNoOldNotes();
  });

  it("aborts an account's pending audit and ignores its late notes after account change", async () => {
    const pending = deferred<NetworkExposureAuditRow[]>();
    state.audit.mockReturnValueOnce(pending.promise);
    const rendered = show();
    await screen.findByText(/PRIVATE-REVIEW-A/);
    fireEvent.click(screen.getByRole("button", { name: "View audit history" }));
    await waitFor(() => expect(state.audit).toHaveBeenCalledTimes(1));
    const signal = readRequest("audit").signal;
    state.userId = accountB;
    state.read.mockResolvedValueOnce(exposure({ review_note: "B review" }));
    rendered.rerender(rendered.view());
    await screen.findByText(/B review/);
    expect(signal.aborted).toBe(true);
    await settle(() => pending.resolve([auditRow()]));
    expectNoOldNotes();
    expect(screen.getByRole("button", { name: "View audit history" })).toBeEnabled();
    expect(state.error).not.toHaveBeenCalled();
  });

  it("tears down private audit during Auth loading and sign-out without retaining editor state", async () => {
    const pending = deferred<NetworkExposureAuditRow[]>();
    state.audit.mockReturnValueOnce(pending.promise);
    const rendered = show();
    await screen.findByText(/PRIVATE-REVIEW-A/);
    fireEvent.click(screen.getByRole("button", { name: "View audit history" }));
    await waitFor(() => expect(state.audit).toHaveBeenCalledTimes(1));
    const signal = readRequest("audit").signal;
    state.loading = true;
    rendered.rerender(rendered.view());
    expect(rendered.container).toBeEmptyDOMElement();
    expect(signal.aborted).toBe(true);
    await settle(() => pending.reject(new Error("PRIVATE abandoned audit diagnostic")));
    state.loading = false;
    state.read.mockResolvedValueOnce(exposure({ review_note: "Rechecked review" }));
    rendered.rerender(rendered.view());
    expectNoOldNotes();
    await screen.findByText(/Rechecked review/);
    expect(screen.getByRole("button", { name: "View audit history" })).toBeEnabled();
    const calls = state.read.mock.calls.length;
    state.userId = null;
    rendered.rerender(rendered.view());
    expect(rendered.container).toBeEmptyDOMElement();
    expect(state.read).toHaveBeenCalledTimes(calls);
    expect(state.error).not.toHaveBeenCalled();
  });

  it("masks exposure and dependent audit on invalidation and synchronously refuses an old toggle", async () => {
    const rendered = show();
    await screen.findByText(/PRIVATE-REVIEW-A/);
    await openAudit();
    const oldToggle = rawSwitchClick(screen.getByRole("switch", { name: switchName }));
    act(() => {
      void rendered.client.invalidateQueries({
        queryKey: ["business-exposure", businessA],
        refetchType: "none",
      });
    });
    expectNoOldNotes();
    expect(screen.queryByRole("switch")).not.toBeInTheDocument();
    act(oldToggle);
    expect(state.write).not.toHaveBeenCalled();
    const next = deferred<NetworkExposureState>();
    state.read.mockReturnValueOnce(next.promise);
    const refresh = screen.getByRole("button", { name: "Refresh network sharing" });
    expect(refresh).toBeEnabled();
    fireEvent.click(refresh);
    expectNoOldNotes();
    await settle(() => next.resolve(exposure({ review_note: "Refreshed review" })));
    await screen.findByText(/Refreshed review/);
    await screen.findByText("PRIVATE-AUDIT-A");
  });

  it("hides failed exposure and raw diagnostics after invalidation, with a usable explicit retry", async () => {
    const rendered = show();
    await screen.findByText(/PRIVATE-REVIEW-A/);
    state.read.mockRejectedValueOnce(new Error("PRIVATE exposure backend diagnostic"));
    act(() => {
      void rendered.client.invalidateQueries({ queryKey: exposureKey(), exact: true });
    });
    expect(await screen.findByRole("alert")).toHaveTextContent("Could not load network sharing.");
    expectNoOldNotes();
    expect(screen.queryByRole("switch")).not.toBeInTheDocument();
    expect(screen.queryByText("PRIVATE exposure backend diagnostic")).not.toBeInTheDocument();
    expect(state.read).toHaveBeenCalledTimes(2);
    state.read.mockResolvedValueOnce(exposure({ review_note: "Retry review" }));
    fireEvent.click(screen.getByRole("button", { name: "Refresh network sharing" }));
    await screen.findByText(/Retry review/);
    expect(state.read).toHaveBeenCalledTimes(3);
  });

  it("masks invalidated audit notes, preserves exposure and retries audit failures generically", async () => {
    const rendered = show();
    await screen.findByText(/PRIVATE-REVIEW-A/);
    await openAudit();
    act(() => {
      void rendered.client.invalidateQueries({
        queryKey: auditKey(),
        exact: true,
        refetchType: "none",
      });
    });
    expect(screen.queryByText("PRIVATE-AUDIT-A")).not.toBeInTheDocument();
    expect(screen.getByText(/PRIVATE-REVIEW-A/)).toBeVisible();
    state.audit.mockRejectedValueOnce(new Error("PRIVATE audit backend diagnostic"));
    fireEvent.click(screen.getByRole("button", { name: "Refresh audit history" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not load network sharing history.",
    );
    expect(screen.queryByText("PRIVATE-AUDIT-A")).not.toBeInTheDocument();
    expect(screen.queryByText("PRIVATE audit backend diagnostic")).not.toBeInTheDocument();
    expect(state.audit).toHaveBeenCalledTimes(2);
    state.audit.mockResolvedValueOnce([auditRow({ note: "Fresh audit note" })]);
    fireEvent.click(screen.getByRole("button", { name: "Refresh audit history" }));
    await screen.findByText("Fresh audit note");
    expect(state.audit).toHaveBeenCalledTimes(3);
    expect(state.read).toHaveBeenCalledTimes(1);
  });

  it("does not revive a hidden audit snapshot on reopen before the new reader finishes", async () => {
    show();
    await screen.findByText(/PRIVATE-REVIEW-A/);
    await openAudit();
    fireEvent.click(screen.getByRole("button", { name: "Hide audit history" }));
    expect(screen.queryByText("PRIVATE-AUDIT-A")).not.toBeInTheDocument();
    const next = deferred<NetworkExposureAuditRow[]>();
    state.audit.mockReturnValueOnce(next.promise);
    fireEvent.click(screen.getByRole("button", { name: "View audit history" }));
    expect(screen.queryByText("PRIVATE-AUDIT-A")).not.toBeInTheDocument();
    await waitFor(() => expect(state.audit).toHaveBeenCalledTimes(2));
    await settle(() => next.resolve([auditRow({ note: "Reopened audit note" })]));
    await screen.findByText("Reopened audit note");
    expect(screen.queryByText("PRIVATE-AUDIT-A")).not.toBeInTheDocument();
  });

  it.each([
    ["pending", false, "Request submitted — an admin will review shortly."],
    ["approved", false, "Sharing is live on the network."],
    ["approved", true, "Network sharing turned off."],
  ] as const)(
    "preserves %s acknowledgement copy for initial expose=%s",
    async (status, initial, copy) => {
      state.read.mockResolvedValue(
        exposure({ expose: initial, status: "approved", review_note: null }),
      );
      state.write.mockResolvedValueOnce({ status, expose: !initial });
      const rendered = show();
      const control = await screen.findByRole("switch", { name: switchName });
      const invalidate = vi.spyOn(rendered.client, "invalidateQueries");
      fireEvent.click(control);
      await waitFor(() => expect(state.write).toHaveBeenCalledTimes(1));
      expect(state.write.mock.calls[0][0]).toEqual({
        data: { businessId: businessA, expose: !initial },
      });
      await waitFor(() => expect(state.success).toHaveBeenCalledWith(copy));
      expect(invalidate).toHaveBeenCalledWith({ queryKey: exposureKey() });
      expect(invalidate).toHaveBeenCalledWith({ queryKey: auditKey() });
      expect(state.error).not.toHaveBeenCalled();
    },
  );

  it("keeps a toggle single-flight even through a raw handler and does not update exposure optimistically", async () => {
    const pending = deferred<WriteResult>();
    state.write.mockReturnValueOnce(pending.promise);
    show();
    const control = await screen.findByRole("switch", { name: switchName });
    const repeated = rawSwitchClick(control);
    fireEvent.click(control);
    expect(state.write).toHaveBeenCalledTimes(1);
    expect(control).toBeDisabled();
    expect(control).not.toBeChecked();
    expect(screen.getByText(/PRIVATE-REVIEW-A/)).toBeVisible();
    act(repeated);
    expect(state.write).toHaveBeenCalledTimes(1);
    await settle(() => pending.resolve({ status: "pending", expose: true }));
    await waitFor(() => expect(state.success).toHaveBeenCalledTimes(1));
  });

  it("silences old A toggle success after A to B to A without unlocking the new A request", async () => {
    const old = deferred<WriteResult>();
    const current = deferred<WriteResult>();
    state.write.mockReturnValueOnce(old.promise).mockReturnValueOnce(current.promise);
    const rendered = show();
    fireEvent.click(await screen.findByRole("switch", { name: switchName }));
    state.userId = accountB;
    state.read.mockResolvedValueOnce(exposure({ review_note: "B review" }));
    rendered.rerender(rendered.view());
    await screen.findByText(/B review/);
    state.userId = accountA;
    state.read.mockResolvedValueOnce(exposure({ review_note: "New A review" }));
    rendered.rerender(rendered.view());
    await screen.findByText(/New A review/);
    fireEvent.click(screen.getByRole("switch", { name: switchName }));
    expect(state.write).toHaveBeenCalledTimes(2);
    const invalidate = vi.spyOn(rendered.client, "invalidateQueries");
    await settle(() => old.resolve({ status: "approved", expose: true }));
    expect(screen.getByRole("switch", { name: switchName })).toBeDisabled();
    expect(state.success).not.toHaveBeenCalled();
    expect(state.error).not.toHaveBeenCalled();
    expect(invalidate).not.toHaveBeenCalled();
    await settle(() => current.resolve({ status: "pending", expose: true }));
    await waitFor(() =>
      expect(state.success).toHaveBeenCalledWith(
        "Request submitted — an admin will review shortly.",
      ),
    );
  });

  it("ignores toggle success if its exact exposure witness was invalidated while awaiting", async () => {
    const pending = deferred<WriteResult>();
    state.write.mockReturnValueOnce(pending.promise);
    const rendered = show();
    fireEvent.click(await screen.findByRole("switch", { name: switchName }));
    await settle(() => {
      void rendered.client.invalidateQueries({
        queryKey: exposureKey(),
        exact: true,
        refetchType: "none",
      });
    });
    const invalidate = vi.spyOn(rendered.client, "invalidateQueries");
    await settle(() => pending.resolve({ status: "approved", expose: true }));
    expect(state.success).not.toHaveBeenCalled();
    expect(state.error).not.toHaveBeenCalled();
    expect(invalidate).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Refresh network sharing" }));
    expect(await screen.findByRole("switch", { name: switchName })).toBeEnabled();
  });

  it("suppresses an abandoned toggle rejection after unmount without toast or invalidation", async () => {
    const pending = deferred<WriteResult>();
    state.write.mockReturnValueOnce(pending.promise);
    const rendered = show();
    fireEvent.click(await screen.findByRole("switch", { name: switchName }));
    const invalidate = vi.spyOn(rendered.client, "invalidateQueries");
    rendered.unmount();
    await settle(() => pending.reject(new Error("PRIVATE abandoned toggle diagnostic")));
    expect(state.success).not.toHaveBeenCalled();
    expect(state.error).not.toHaveBeenCalled();
    expect(invalidate).not.toHaveBeenCalled();
  });

  it("reports a generic current toggle failure and releases only its current single-flight lock", async () => {
    const pending = deferred<WriteResult>();
    state.write.mockReturnValueOnce(pending.promise);
    show();
    const control = await screen.findByRole("switch", { name: switchName });
    fireEvent.click(control);
    expect(control).toBeDisabled();
    await settle(() => pending.reject(new Error("PRIVATE network sharing backend diagnostic")));
    await waitFor(() =>
      expect(state.error).toHaveBeenCalledWith("Could not update network sharing."),
    );
    expect(state.error).toHaveBeenCalledTimes(1);
    expect(control).toBeEnabled();
    expect(
      screen.queryByText("PRIVATE network sharing backend diagnostic"),
    ).not.toBeInTheDocument();
    expect(state.success).not.toHaveBeenCalled();
    expect(state.write).toHaveBeenCalledTimes(1);
  });
});
