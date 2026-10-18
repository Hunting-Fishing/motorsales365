import React from "react";
import { flushSync } from "react-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Route } from "./lto-check";
import { isOperationalLayoutPath } from "@/lib/operational-layout";

type ReadRequest = { accountId: string; from: number; to: number; signal: AbortSignal };
type ListingsResult = { data: unknown; error: null | { message: string } };
const state = vi.hoisted(() => ({
  accountId: "" as string | null,
  loading: false,
  allowVerify: false,
  calls: [] as Array<{ method: string; args: unknown[] }>,
  listings: vi.fn<(request: ReadRequest) => Promise<ListingsResult>>(),
  documents:
    vi.fn<(options: { data: { listingId: string }; signal?: AbortSignal }) => Promise<unknown>>(),
  verify: vi.fn<(options: { data: { listingId: string } }) => Promise<{ status: string }>>(),
  remove: vi.fn(),
  storage: vi.fn(),
  sdkWrite: vi.fn(),
  forbidden: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
  warning: vi.fn(),
  info: vi.fn(),
}));
vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => ({
    user: state.accountId === null ? null : { id: state.accountId },
    loading: state.loading,
  }),
}));
vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: unknown) => ({ options }),
  Link: ({ to, children, ...props }: React.PropsWithChildren<{ to: string }>) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
  useRouterState: ({
    select,
  }: {
    select: (value: { location: { pathname: string; hash: string } }) => unknown;
  }) => select({ location: { pathname: "/lto-check", hash: "" } }),
}));
vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock("@/lib/listing-verification.functions", () => ({
  getListingVerification: state.documents,
  verifyListingDocuments: state.verify,
  deleteListingDocument: state.remove,
}));
vi.mock("@/components/site-header", () => ({
  SiteHeader: () => <header data-testid="chrome-header" />,
}));
vi.mock("@/components/site-footer", () => ({
  SiteFooter: () => <footer data-testid="chrome-footer" />,
}));
vi.mock("@/components/cookie-banner", () => ({
  CookieBanner: () => <div data-testid="chrome-cookie" />,
}));
vi.mock("@/components/PaymentTestModeBanner", () => ({
  PaymentTestModeBanner: () => <div data-testid="chrome-payment" />,
}));
vi.mock("@/components/mobile-tab-bar", () => ({
  MobileTabBar: () => <nav data-testid="chrome-mobile" />,
}));
vi.mock("@/components/support/floating-help-widget", () => ({
  FloatingHelpWidget: () => <div data-testid="chrome-help" />,
}));
vi.mock("@/components/notifications-listener", () => ({
  NotificationsListener: () => <div data-testid="chrome-notifications" />,
}));
vi.mock("sonner", () => ({
  toast: {
    success: state.success,
    error: state.error,
    warning: state.warning,
    info: state.info,
  },
}));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: (table: string) => {
      state.calls.push({ method: "from", args: [table] });
      if (table !== "listings") {
        state.sdkWrite(table);
        throw new Error("Unexpected synthetic SDK writer.");
      }
      let accountId = "";
      let from = 0;
      let to = 49;
      const chain = {
        select: (...args: unknown[]) => {
          state.calls.push({ method: "select", args });
          return chain;
        },
        eq: (...args: unknown[]) => {
          state.calls.push({ method: "eq", args });
          accountId = String(args[1]);
          return chain;
        },
        order: (...args: unknown[]) => {
          state.calls.push({ method: "order", args });
          return chain;
        },
        range: (start: number, end: number) => {
          state.calls.push({ method: "range", args: [start, end] });
          from = start;
          to = end;
          return chain;
        },
        abortSignal: (signal: AbortSignal) => {
          state.calls.push({ method: "abortSignal", args: [signal] });
          return state.listings({ accountId, from, to, signal });
        },
      };
      return chain;
    },
    storage: {
      from: (...args: unknown[]) => {
        state.storage(...args);
        throw new Error("No synthetic Storage operation expected.");
      },
    },
    rpc: (...args: unknown[]) => {
      state.forbidden(...args);
      throw new Error("No RPC expected.");
    },
    channel: (...args: unknown[]) => {
      state.forbidden(...args);
      throw new Error("No realtime expected.");
    },
    auth: {
      getUser: () => {
        state.forbidden();
        throw new Error("No Auth I/O expected.");
      },
    },
  },
}));

const accountA = "91000000-0000-4000-8000-000000000001";
const accountB = "91000000-0000-4000-8000-000000000002";
const clients: QueryClient[] = [];
const Page = Route.options.component as React.ComponentType;
const listing = (number = 1, accountId = accountA) => ({
  id: `92000000-0000-4000-8000-${String(number).padStart(12, "0")}`,
  user_id: accountId,
  title: `Synthetic listing ${number}`,
  category_slug: number % 2 ? "car" : "parts",
});
const rows = (count: number, accountId = accountA, offset = 0) =>
  Array.from({ length: count }, (_, n) => listing(n + offset + 1, accountId));
function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}
function show() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: 3, staleTime: Infinity, gcTime: Infinity } },
  });
  clients.push(client);
  const view = () => (
    <QueryClientProvider client={client}>
      <Page />
    </QueryClientProvider>
  );
  return { ...render(view()), client, view };
}
const selector = () => screen.getByRole("combobox", { name: "Your listing" }) as HTMLSelectElement;
async function ready() {
  await screen.findByRole("combobox", { name: "Your listing" });
}
const select = (id = listing().id) => fireEvent.change(selector(), { target: { value: id } });
function ownedQuery(client: QueryClient, page = 0, accountId = state.accountId) {
  const found = client
    .getQueryCache()
    .findAll({ queryKey: ["lto-owned-listings", accountId] })
    .filter((q) => q.queryKey[3] === page);
  expect(found).toHaveLength(1);
  return found[0];
}
function capture(element: HTMLElement, name: "onChange" | "onClick") {
  const key = Object.getOwnPropertyNames(element).find((value) =>
    value.startsWith("__reactProps$"),
  );
  if (!key) throw new Error("Missing synthetic React props.");
  const value: unknown = Reflect.get(Reflect.get(element, key) as object, name);
  if (typeof value !== "function") throw new Error("Missing synthetic callback.");
  return value as (event?: unknown) => unknown;
}
async function settle(work: () => void) {
  await act(async () => {
    work();
    await Promise.resolve();
    await new Promise((yes) => setTimeout(yes, 0));
  });
}
const noDocumentForm = () =>
  expect(screen.queryByLabelText("Certificate of Registration (CR) file")).not.toBeInTheDocument();
beforeEach(() => {
  for (const value of Object.values(state))
    if (typeof value === "function" && "mockReset" in value) value.mockReset();
  state.accountId = accountA;
  state.loading = false;
  state.allowVerify = false;
  state.calls = [];
  state.listings.mockImplementation(async ({ accountId }) => ({
    data: [listing(1, accountId)],
    error: null,
  }));
  state.documents.mockResolvedValue({ documents: [], verification: null });
  state.verify.mockResolvedValue({ status: "lto_verified" });
});
afterEach(() => {
  cleanup();
  for (const client of clients.splice(0)) client.clear();
  vi.restoreAllMocks();
  expect(state.storage).not.toHaveBeenCalled();
  expect(state.sdkWrite).not.toHaveBeenCalled();
  expect(state.forbidden).not.toHaveBeenCalled();
  expect(state.remove).not.toHaveBeenCalled();
  if (!state.allowVerify) expect(state.verify).not.toHaveBeenCalled();
});

describe("LTO owner-listing route integration (synthetic external boundaries)", () => {
  it.each(["loading", "signed-out", "blank"])(
    "keeps listings/documents inactive for %s Auth state",
    (mode) => {
      state.loading = mode === "loading";
      state.accountId = mode === "signed-out" ? null : mode === "blank" ? "  " : accountA;
      show();
      expect(state.listings).not.toHaveBeenCalled();
      expect(state.documents).not.toHaveBeenCalled();
      expect(screen.queryByRole("combobox", { name: "Your listing" })).not.toBeInTheDocument();
      noDocumentForm();
    },
  );
  it("keeps actual compact SiteLayout/main/chrome and removes the whole marketing image/hotspots", async () => {
    show();
    await ready();
    expect(screen.getByRole("main")).toContainElement(
      screen.getByRole("heading", { name: "LTO document check" }),
    );
    for (const name of [
      "header",
      "footer",
      "cookie",
      "payment",
      "mobile",
      "help",
      "notifications",
    ]) {
      expect(screen.getAllByTestId(`chrome-${name}`)).toHaveLength(1);
    }
    expect(screen.queryByRole("img", { name: /365 Motor Sales/ })).not.toBeInTheDocument();
    for (const name of [
      "365 Motor Sales home",
      "Browse cars",
      "Browse motorcycles",
      "Browse trucks",
      "Browse heavy equipment",
      "Browse parts",
      "Browse tires",
      "Find repair shops",
      "Related businesses",
    ]) {
      expect(screen.queryByRole("link", { name })).not.toBeInTheDocument();
    }
    expect(screen.getByText(/not official LTO authentication/)).toBeInTheDocument();
    noDocumentForm();
  });
  it("uses exactly the seven owner-listing read vectors, scoped key/options and copied rows", async () => {
    const source = [listing()];
    state.listings.mockResolvedValue({ data: source, error: null });
    const shown = show();
    await ready();
    const q = ownedQuery(shown.client);
    const signal = state.listings.mock.calls[0][0].signal;
    expect(state.calls).toEqual([
      { method: "from", args: ["listings"] },
      { method: "select", args: ["id,user_id,title,category_slug"] },
      { method: "eq", args: ["user_id", accountA] },
      { method: "order", args: ["created_at", { ascending: false }] },
      { method: "order", args: ["id", { ascending: true }] },
      { method: "range", args: [0, 49] },
      { method: "abortSignal", args: [signal] },
    ]);
    expect(signal).toBeInstanceOf(AbortSignal);
    expect(q.queryKey).toEqual(["lto-owned-listings", accountA, expect.any(String), 0]);
    expect(q.options).toMatchObject({
      staleTime: 0,
      gcTime: 0,
      refetchOnMount: "always",
      retry: false,
      placeholderData: undefined,
      structuralSharing: false,
    });
    const cached = q.state.data as { accountId: string; page: number; value: unknown[] };
    expect(cached).toEqual({ accountId: accountA, page: 0, value: source });
    expect(cached.value).not.toBe(source);
    expect(cached.value[0]).not.toBe(source[0]);
    expect(Object.isFrozen(cached.value)).toBe(true);
    expect(Object.isFrozen(cached.value[0])).toBe(true);
    expect(selector().labels?.[0]).toHaveTextContent("Your listing");
    expect(state.documents).not.toHaveBeenCalled();
  });
  it("mounts the actual document section only after current native selection and keeps read transports separate", async () => {
    show();
    await ready();
    noDocumentForm();
    select();
    expect(await screen.findByLabelText("Certificate of Registration (CR) file")).toHaveAttribute(
      "type",
      "file",
    );
    expect(state.documents).toHaveBeenCalledTimes(1);
    expect(state.documents).toHaveBeenCalledWith({
      data: { listingId: listing().id },
      signal: expect.any(AbortSignal),
    });
    expect(state.listings).toHaveBeenCalledTimes(1);
    expect(state.calls.filter((c) => c.method === "from")).toHaveLength(1);
  });
  it("delegates one current verification through the actual document component with its original DTO", async () => {
    state.allowVerify = true;
    state.documents.mockResolvedValue({
      verification: null,
      documents: [
        {
          id: "93000000-0000-4000-8000-000000000001",
          doc_type: "cr",
          storage_path: `${accountA}/synthetic.jpg`,
          mime_type: "image/jpeg",
          file_size: 2,
          uploaded_at: "2026-10-18T00:00:00.000Z",
        },
      ],
    });
    show();
    await ready();
    select();
    fireEvent.click(await screen.findByRole("button", { name: "Verify documents" }));
    await waitFor(() => expect(state.verify).toHaveBeenCalledTimes(1));
    expect(state.verify).toHaveBeenCalledWith({ data: { listingId: listing().id } });
    await waitFor(() => expect(state.success).toHaveBeenCalledWith("LTO Verified ✓ Badge earned."));
  });
  it("shows genuine first-page empty state and a current create-listing link without document reads", async () => {
    state.listings.mockResolvedValue({ data: [], error: null });
    show();
    expect(
      await screen.findByText("No saved listings found for your account."),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Create a listing" })).toHaveAttribute("href", "/sell");
    expect(screen.getByRole("button", { name: "Next page" })).toBeDisabled();
    expect(state.documents).not.toHaveBeenCalled();
  });
  it("paginates exact stable ranges and retires selected document/old selector/old page callbacks", async () => {
    state.listings.mockImplementation(async ({ accountId, from }) => ({
      data: from === 0 ? rows(50, accountId) : rows(1, accountId, 50),
      error: null,
    }));
    const shown = show();
    await ready();
    select();
    await screen.findByLabelText("Certificate of Registration (CR) file");
    const oldSelect = capture(selector(), "onChange");
    const oldNext = capture(screen.getByRole("button", { name: "Next page" }), "onClick");
    fireEvent.click(screen.getByRole("button", { name: "Next page" }));
    await waitFor(() =>
      expect(
        within(selector()).getByRole("option", { name: "Synthetic listing 51 — car" }),
      ).toBeInTheDocument(),
    );
    expect(selector()).toHaveValue("");
    noDocumentForm();
    await settle(() => {
      void oldSelect({ currentTarget: { value: listing().id } });
      void oldNext();
    });
    expect(state.listings).toHaveBeenCalledTimes(2);
    expect(state.documents).toHaveBeenCalledTimes(1);
    expect(state.listings.mock.calls.map(([request]) => [request.from, request.to])).toEqual([
      [0, 49],
      [50, 99],
    ]);
    expect(screen.getByRole("button", { name: "Next page" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Previous page" }));
    await ready();
    await waitFor(() => expect(state.listings).toHaveBeenCalledTimes(3));
    expect(state.listings.mock.calls[2][0]).toMatchObject({ from: 0, to: 49 });
    expect(ownedQuery(shown.client).queryKey[3]).toBe(0);
    expect(selector()).toHaveValue("");
    noDocumentForm();
  });
  it("does not page forward from a partial first page and keeps all owner categories selectable", async () => {
    state.listings.mockResolvedValue({ data: rows(2), error: null });
    show();
    await ready();
    expect(within(selector()).getAllByRole("option")).toHaveLength(3);
    expect(
      within(selector()).getByRole("option", { name: "Synthetic listing 2 — parts" }),
    ).toHaveValue(listing(2).id);
    expect(screen.getByRole("button", { name: "Next page" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Previous page" })).toBeDisabled();
  });
  it.each([
    null,
    [listing(1, accountB)],
    [{ ...listing(), id: "not-a-uuid" }],
    [listing(), listing()],
    rows(51),
  ])("rejects malformed/foreign/duplicate/oversized page %#", async (data) => {
    state.listings.mockResolvedValue({ data, error: null });
    show();
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Your listings could not be loaded.",
    );
    expect(screen.queryByRole("combobox", { name: "Your listing" })).not.toBeInTheDocument();
    expect(state.listings).toHaveBeenCalledTimes(1);
    expect(state.documents).not.toHaveBeenCalled();
  });
  it.each(["provider error", "transport rejection"])(
    "shows generic %s instead of false empty state",
    async (mode) => {
      if (mode === "provider error")
        state.listings.mockResolvedValue({
          data: [listing()],
          error: { message: "PRIVATE PROVIDER" },
        });
      else state.listings.mockRejectedValue(new Error("PRIVATE PROVIDER"));
      show();
      expect(await screen.findByRole("alert")).toHaveTextContent(
        "Your listings could not be loaded.",
      );
      expect(
        screen.queryByText("No saved listings found for your account."),
      ).not.toBeInTheDocument();
      expect(screen.queryByText("PRIVATE PROVIDER")).not.toBeInTheDocument();
      expect(state.listings).toHaveBeenCalledTimes(1);
    },
  );
  it.each(["account ABA", "loading", "sign-out"])(
    "retires actual document selection and captured selector on %s",
    async (mode) => {
      const shown = show();
      await ready();
      select();
      await screen.findByLabelText("Certificate of Registration (CR) file");
      const oldSelect = capture(selector(), "onChange");
      flushSync(() => {
        state.accountId = mode === "account ABA" ? accountB : mode === "sign-out" ? null : accountA;
        state.loading = mode === "loading";
        shown.rerender(shown.view());
      });
      noDocumentForm();
      if (mode === "account ABA") {
        await ready();
        flushSync(() => {
          state.accountId = accountA;
          shown.rerender(shown.view());
        });
        await ready();
      }
      await settle(() => {
        void oldSelect({ currentTarget: { value: listing().id } });
      });
      noDocumentForm();
      expect(state.documents).toHaveBeenCalledTimes(1);
      if (mode === "account ABA") expect(selector()).toHaveValue("");
    },
  );
  it.each(["invalidated", "paused", "error"])(
    "masks selected documents and old selection in %s read state",
    async (mode) => {
      const shown = show();
      await ready();
      select();
      await screen.findByLabelText("Certificate of Registration (CR) file");
      const oldSelect = capture(selector(), "onChange");
      const q = ownedQuery(shown.client);
      act(() => {
        if (mode === "invalidated")
          void shown.client.invalidateQueries({
            queryKey: q.queryKey,
            exact: true,
            refetchType: "none",
          });
        else
          q.setState(
            mode === "paused"
              ? { fetchStatus: "paused" }
              : { status: "error", error: new Error("private") },
          );
      });
      noDocumentForm();
      expect(screen.queryByRole("combobox", { name: "Your listing" })).not.toBeInTheDocument();
      await settle(() => {
        void oldSelect({ currentTarget: { value: listing().id } });
      });
      expect(state.documents).toHaveBeenCalledTimes(1);
      if (mode === "invalidated") {
        fireEvent.click(screen.getByRole("button", { name: "Refresh listings" }));
        await ready();
        expect(selector()).toHaveValue("");
      }
    },
  );
  it("retires selection on whole QueryState replacement with identical data and permits only new selection", async () => {
    const shown = show();
    await ready();
    select();
    await screen.findByLabelText("Certificate of Registration (CR) file");
    const oldSelect = capture(selector(), "onChange");
    const q = ownedQuery(shown.client);
    act(() => {
      q.setState({ data: q.state.data });
    });
    await ready();
    noDocumentForm();
    expect(selector()).toHaveValue("");
    await settle(() => {
      void oldSelect({ currentTarget: { value: listing().id } });
    });
    expect(state.documents).toHaveBeenCalledTimes(1);
    select();
    await screen.findByLabelText("Certificate of Registration (CR) file");
    expect(state.documents).toHaveBeenCalledTimes(2);
  });
  it("rejects a forged selection outside the current validated page", async () => {
    show();
    await ready();
    const choose = capture(selector(), "onChange");
    act(() => {
      void choose({ currentTarget: { value: listing(999).id } });
    });
    expect(selector()).toHaveValue("");
    expect(state.documents).not.toHaveBeenCalled();
    noDocumentForm();
  });
  it("does not adopt injected cached rows while the fresh listing read is pending", async () => {
    const pending = deferred<ListingsResult>();
    state.listings.mockReturnValue(pending.promise);
    const shown = show();
    await waitFor(() => expect(state.listings).toHaveBeenCalledTimes(1));
    act(() => {
      shown.client.setQueryData(ownedQuery(shown.client).queryKey, {
        accountId: accountA,
        page: 0,
        value: [listing()],
      });
    });
    expect(screen.queryByRole("combobox", { name: "Your listing" })).not.toBeInTheDocument();
    await settle(() => pending.resolve({ data: [listing()], error: null }));
    await ready();
    expect(selector()).toHaveValue("");
    expect(state.documents).not.toHaveBeenCalled();
  });
  it("ignores an abort-ignoring late prior-account page after a fresh account read", async () => {
    const pending = deferred<ListingsResult>();
    state.listings.mockImplementation(({ accountId }) =>
      accountId === accountA
        ? pending.promise
        : Promise.resolve({ data: [listing(2, accountB)], error: null }),
    );
    const shown = show();
    await waitFor(() => expect(state.listings).toHaveBeenCalledTimes(1));
    const oldSignal = state.listings.mock.calls[0][0].signal;
    flushSync(() => {
      state.accountId = accountB;
      shown.rerender(shown.view());
    });
    await ready();
    expect(oldSignal.aborted).toBe(true);
    await settle(() => pending.resolve({ data: [listing()], error: null }));
    expect(
      within(selector()).getByRole("option", { name: "Synthetic listing 2 — parts" }),
    ).toHaveValue(listing(2).id);
    expect(
      within(selector()).queryByRole("option", { name: "Synthetic listing 1 — car" }),
    ).not.toBeInTheDocument();
    expect(state.documents).not.toHaveBeenCalled();
  });
  it("adds only the exact document-check presentation path, not a new operational family", () => {
    for (const path of ["/lto-check", "/lto-check/"])
      expect(isOperationalLayoutPath(path)).toBe(true);
    for (const path of [
      "/lto-checkx",
      "/lto-check/a",
      "/LTO-check",
      "/lto-check//",
      "/lto-check?listing=x",
    ]) {
      expect(isOperationalLayoutPath(path)).toBe(false);
    }
  });
});
