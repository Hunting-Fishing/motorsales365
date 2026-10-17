import React, { StrictMode } from "react";
import { flushSync } from "react-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { NetworkPartInquiryDialog } from "./network-part-inquiry-dialog";
import type { NetworkStockRow } from "@/lib/network-stock.functions";
import type { NetworkInquiryInput } from "@/lib/network-inquiry";

type InquiryResult = { ok: true; id: string };
type TrackingOptions = {
  description: string;
  action: { label: string; onClick: () => void };
};
const state = vi.hoisted(() => ({
  userId: "" as string | null,
  email: "" as string | null | undefined,
  loading: false,
  submit: vi.fn<(options: { data: NetworkInquiryInput }) => Promise<InquiryResult>>(),
  success: vi.fn<(message: string, options: TrackingOptions) => void>(),
  error: vi.fn<(message: string) => void>(),
}));
vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => ({
    user: state.userId ? { id: state.userId, email: state.email } : null,
    loading: state.loading,
  }),
}));
vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock("@/lib/network-stock.functions", () => ({ submitNetworkPartInquiry: state.submit }));
vi.mock("sonner", () => ({ toast: { success: state.success, error: state.error } }));
vi.mock("@/components/ui/dialog", async () => {
  const R = await import("react");
  const Context = R.createContext({ open: false, change: (_open: boolean) => {} });
  const Plain = ({ children }: React.PropsWithChildren) => <div>{children}</div>;
  return {
    Dialog: ({
      open,
      onOpenChange,
      children,
    }: React.PropsWithChildren<{ open: boolean; onOpenChange: (open: boolean) => void }>) => (
      <Context.Provider value={{ open, change: onOpenChange }}>{children}</Context.Provider>
    ),
    DialogContent: ({ children }: React.PropsWithChildren) => {
      const scope = R.useContext(Context);
      return scope.open ? (
        <section
          role="dialog"
          onKeyDown={(event) => {
            if (event.key === "Escape") scope.change(false);
          }}
        >
          {children}
        </section>
      ) : null;
    },
    DialogHeader: Plain,
    DialogFooter: Plain,
    DialogTitle: ({ children }: React.PropsWithChildren) => <h2>{children}</h2>,
    DialogDescription: ({ children }: React.PropsWithChildren) => <p>{children}</p>,
  };
});

const accountA = "91000000-0000-4000-8000-000000000001";
const accountB = "91000000-0000-4000-8000-000000000002";
const businessA = "92000000-0000-4000-8000-000000000001";
const businessB = "92000000-0000-4000-8000-000000000002";
const itemA = "93000000-0000-4000-8000-000000000001";
const itemB = "93000000-0000-4000-8000-000000000002";
const sourceId = "94000000-0000-4000-8000-000000000001";
const inquiryId = "95000000-0000-4000-8000-000000000001";
const emailA = "person.a@example.test";
const emailB = "person.b@example.test";
const genericError = "Could not confirm the request. Check with the shop before sending it again.";
const clients: QueryClient[] = [];
const submitted = vi.fn<() => void>();
const closed = vi.fn<() => void>();

function stock(overrides: Partial<NetworkStockRow> = {}): NetworkStockRow {
  return {
    id: itemA,
    business_id: businessA,
    sku: "SYN-SKU",
    name: "Synthetic public part",
    category: "Parts",
    brand: "Synthetic brand",
    unit: "pc",
    qty_on_hand: 12,
    available_qty: 10,
    reserved_qty: 2,
    price: 125.5,
    catalog_part_id: null,
    manufacturer_part_number: "SYN-001",
    oem_part_number: null,
    catalog_manufacturer: null,
    catalog_part_number: null,
    item_condition: "new",
    lead_time_hours: 2,
    fulfillment_methods: ["pickup"],
    warranty_months: 6,
    stock_location_id: sourceId,
    stock_location_name: "Public source location",
    updated_at: "2026-10-18T00:00:00.000Z",
    business_name: "Public synthetic supplier",
    business_slug: "synthetic-supplier",
    city: "Synthetic city",
    province: "Synthetic province",
    region: "Synthetic region",
    lat: null,
    lng: null,
    compatible_makes: null,
    compatible_models: null,
    year_min: null,
    year_max: null,
    fitment_profiles: [],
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
      queries: { retry: 3, staleTime: Infinity, gcTime: Infinity },
      mutations: { retry: false },
    },
  });
  clients.push(client);
  return client;
}
type Props = React.ComponentProps<typeof NetworkPartInquiryDialog>;
function show(initial: Partial<Props> = {}, strict = false) {
  const client = newClient();
  const defaults: Props = { row: stock(), onClose: closed, onSubmitted: submitted, ...initial };
  const view = (overrides: Partial<Props> = {}) => {
    const content = (
      <QueryClientProvider client={client}>
        <NetworkPartInquiryDialog {...defaults} {...overrides} />
      </QueryClientProvider>
    );
    return strict ? <StrictMode>{content}</StrictMode> : content;
  };
  return { ...render(view()), view, client };
}
function form() {
  const element = screen.getByRole("textbox", { name: "Your name" }).closest("form");
  if (!element) throw new Error("Missing synthetic inquiry form.");
  return element;
}
function fill(email = emailA) {
  fireEvent.change(screen.getByRole("textbox", { name: "Your name" }), {
    target: { value: "  Synthetic customer  " },
  });
  fireEvent.change(screen.getByRole("textbox", { name: "Email" }), { target: { value: email } });
  fireEvent.change(screen.getByRole("textbox", { name: "Phone (optional)" }), {
    target: { value: " +639000000001 " },
  });
  fireEvent.change(screen.getByRole("spinbutton", { name: "Quantity" }), {
    target: { value: "3.5" },
  });
  fireEvent.change(screen.getByRole("textbox", { name: "Message (optional)" }), {
    target: { value: "  PRIVATE-VEHICLE-DETAILS  " },
  });
}
function expectFresh(email = emailA) {
  expect(screen.getByRole("textbox", { name: "Your name" })).toHaveValue("");
  expect(screen.getByRole("textbox", { name: "Email" })).toHaveValue(email);
  expect(screen.getByRole("textbox", { name: "Phone (optional)" })).toHaveValue("");
  expect(screen.getByRole("spinbutton", { name: "Quantity" })).toHaveValue(1);
  expect(screen.getByRole("textbox", { name: "Message (optional)" })).toHaveValue("");
}
function rawHandler(control: HTMLElement, name: "onSubmit" | "onClick" | "onKeyDown" | "onChange") {
  const key = Object.getOwnPropertyNames(control).find((value) =>
    value.startsWith("__reactProps$"),
  );
  if (!key) throw new Error("Missing synthetic React handler.");
  const props: unknown = Reflect.get(control, key);
  if (!props || typeof props !== "object") throw new Error("Missing synthetic React handler.");
  const handler: unknown = Reflect.get(props, name);
  if (typeof handler !== "function") throw new Error("Missing synthetic React handler.");
  return () =>
    handler({ preventDefault: () => {}, key: "Escape", target: { value: "STALE-PRIVATE-DRAFT" } });
}
async function settle(work: () => void) {
  await act(async () => {
    work();
    await Promise.resolve();
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}
function noFeedback() {
  expect(state.success).not.toHaveBeenCalled();
  expect(state.error).not.toHaveBeenCalled();
  expect(submitted).not.toHaveBeenCalled();
  expect(closed).not.toHaveBeenCalled();
}
function trackingAction() {
  const call = state.success.mock.calls.find(([message]) => message === "Request sent");
  if (!call?.[1]?.action) throw new Error("Missing synthetic tracking action.");
  expect(call[1]).toMatchObject({
    description: "Track its status in My part requests.",
    action: { label: "Track" },
  });
  return call[1].action.onClick;
}
function followTracking(action: () => void, count = 1) {
  let href = "";
  let assignments = 0;
  const location = Object.defineProperty({}, "href", {
    get: () => href,
    set: (value: string) => {
      href = value;
      assignments++;
    },
  });
  // This tiny synchronous stub exists ONLY while invoking the captured action.
  // Restore it before rendering, awaiting or allowing any browser/React work.
  vi.stubGlobal("window", { location });
  try {
    for (let index = 0; index < count; index++) action();
  } finally {
    vi.unstubAllGlobals();
  }
  return { href, assignments };
}

beforeEach(() => {
  state.userId = accountA;
  state.email = emailA;
  state.loading = false;
  state.submit.mockReset().mockResolvedValue({ ok: true, id: inquiryId });
  state.success.mockReset();
  state.error.mockReset();
  submitted.mockReset();
  closed.mockReset();
});
afterEach(() => {
  cleanup();
  clients.splice(0).forEach((client) => client.clear());
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

// Actual component/React/QueryClient; only Auth, server function, notifications
// and the Dialog DOM shell are synthetic. No API/JWT/RLS, real contact outreach,
// server write cancellation, durable inquiry, live navigation or device proof.
describe("private network inquiry dialog lifetimes", () => {
  it("associates each visible label with a unique real input while retaining guest-capable controls", () => {
    show();
    const controls = [
      screen.getByRole("textbox", { name: "Your name" }),
      screen.getByRole("spinbutton", { name: "Quantity" }),
      screen.getByRole("textbox", { name: "Email" }),
      screen.getByRole("textbox", { name: "Phone (optional)" }),
      screen.getByRole("textbox", { name: "Message (optional)" }),
    ];
    expect(new Set(controls.map((control) => control.id)).size).toBe(5);
    for (const control of controls) {
      expect(control.id).not.toBe("");
      const label = [...document.querySelectorAll("label")].find(
        (candidate) => candidate.htmlFor === control.id,
      );
      expect(label).toBeDefined();
    }
    expect(screen.getByRole("textbox", { name: "Your name" })).toBeRequired();
    expect(screen.getByRole("textbox", { name: "Email" })).toBeRequired();
    expect(screen.getByRole("spinbutton", { name: "Quantity" })).toHaveAttribute("min", "1");
    expectFresh();
  });

  it("renders neither private fields nor a request while closed or Auth is loading with a retained user", () => {
    const view = show({ row: null });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    state.loading = true;
    view.rerender(view.view({ row: stock() }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.queryByDisplayValue(emailA)).not.toBeInTheDocument();
    expect(state.submit).not.toHaveBeenCalled();
    expect(view.client.getQueryCache().getAll()).toHaveLength(0);
  });

  it.each(["guest", "missing-email"] as const)(
    "starts %s with an empty contact email instead of another account's email",
    (kind) => {
      if (kind === "guest") state.userId = null;
      else state.email = undefined;
      show();
      expectFresh("");
    },
  );

  it.each([
    "account",
    "email",
    "guest",
    "item",
    "supplier",
    "snapshot",
    "close",
    "loading",
  ] as const)("clears all private draft fields after %s changes", (transition) => {
    const view = show();
    fill("private.contact@example.test");
    const overrides: Partial<Props> = {};
    let expectedEmail = emailA;
    if (transition === "account") {
      state.userId = accountB;
      state.email = emailB;
      expectedEmail = emailB;
    }
    if (transition === "email") {
      state.email = emailB;
      expectedEmail = emailB;
    }
    if (transition === "guest") {
      state.userId = null;
      expectedEmail = "";
    }
    if (transition === "item") overrides.row = stock({ id: itemB });
    if (transition === "supplier") overrides.row = stock({ business_id: businessB });
    if (transition === "snapshot")
      overrides.row = stock({ name: "Different public snapshot", price: 250 });
    if (transition === "close") {
      view.rerender(view.view({ row: null }));
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    }
    if (transition === "loading") {
      state.loading = true;
      view.rerender(view.view());
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      state.loading = false;
    }
    view.rerender(view.view(overrides));
    expectFresh(expectedEmail);
    expect(state.submit).not.toHaveBeenCalled();
  });

  it("does not carry a guest's typed contact information into a newly signed-in account", () => {
    state.userId = null;
    const view = show();
    fill("private.guest@example.test");
    state.userId = accountB;
    state.email = emailB;
    view.rerender(view.view());
    expectFresh(emailB);
  });

  it("preserves a current draft for an equivalent source snapshot rather than resetting on object identity alone", () => {
    const view = show();
    fill();
    view.rerender(view.view({ row: stock() }));
    expect(screen.getByRole("textbox", { name: "Your name" })).toHaveValue(
      "  Synthetic customer  ",
    );
    expect(screen.getByRole("textbox", { name: "Message (optional)" })).toHaveValue(
      "  PRIVATE-VEHICLE-DETAILS  ",
    );
    expect(screen.getByRole("spinbutton", { name: "Quantity" })).toHaveValue(3.5);
  });

  it.each(["signed-in", "guest"] as const)(
    "preserves the complete %s DTO including fractional conversion and optional strings",
    async (kind) => {
      if (kind === "guest") state.userId = null;
      const view = show();
      fill("typed.contact@example.test");
      fireEvent.submit(form());
      await waitFor(() => expect(submitted).toHaveBeenCalledTimes(1));
      expect(state.submit).toHaveBeenCalledExactlyOnceWith({
        data: {
          business_id: businessA,
          item_id: itemA,
          sku: "SYN-SKU",
          part_name: "Synthetic public part",
          quantity: 3.5,
          contact_name: "  Synthetic customer  ",
          contact_email: "typed.contact@example.test",
          contact_phone: " +639000000001 ",
          message: "  PRIVATE-VEHICLE-DETAILS  ",
        },
      });
      expect(closed).toHaveBeenCalledTimes(1);
      if (kind === "signed-in") {
        expect(state.success).toHaveBeenCalledTimes(1);
        trackingAction();
        expect(submitted.mock.invocationCallOrder[0]).toBeLessThan(
          state.success.mock.invocationCallOrder[0],
        );
        expect(state.success.mock.invocationCallOrder[0]).toBeLessThan(
          closed.mock.invocationCallOrder[0],
        );
      } else expect(state.success).not.toHaveBeenCalled();
      expect(view.client.getQueryCache().getAll()).toHaveLength(0);
    },
  );

  it.each(["", "0"])(
    "retains Number(quantity)||1 fallback for input %j and null optional values",
    async (value) => {
      state.userId = null;
      show({ row: stock({ sku: null }) });
      fireEvent.change(screen.getByRole("textbox", { name: "Your name" }), {
        target: { value: "Synthetic guest" },
      });
      fireEvent.change(screen.getByRole("textbox", { name: "Email" }), {
        target: { value: "guest@example.test" },
      });
      fireEvent.change(screen.getByRole("spinbutton", { name: "Quantity" }), { target: { value } });
      fireEvent.submit(form());
      await waitFor(() => expect(submitted).toHaveBeenCalledTimes(1));
      expect(state.submit).toHaveBeenCalledExactlyOnceWith({
        data: {
          business_id: businessA,
          item_id: itemA,
          sku: null,
          part_name: "Synthetic public part",
          quantity: 1,
          contact_name: "Synthetic guest",
          contact_email: "guest@example.test",
          contact_phone: null,
          message: null,
        },
      });
      expect(state.success).not.toHaveBeenCalled();
    },
  );

  it("single-flights same-tick submissions and freezes dispatched draft fields without optimistic success", async () => {
    const pending = deferred<InquiryResult>();
    state.submit.mockReturnValueOnce(pending.promise);
    show();
    fill();
    const submit = rawHandler(form(), "onSubmit");
    act(() => {
      submit();
      submit();
    });
    expect(state.submit).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "Sending…" })).toBeDisabled();
    fireEvent.change(screen.getByRole("textbox", { name: "Email" }), {
      target: { value: "changed.during.write@example.test" },
    });
    expect(screen.getByRole("textbox", { name: "Email" })).toHaveValue(emailA);
    noFeedback();
    await settle(() => pending.resolve({ ok: true, id: inquiryId }));
    expect(submitted).toHaveBeenCalledTimes(1);
    expect(closed).toHaveBeenCalledTimes(1);
  });

  it.each(["account", "email", "guest", "source", "close", "loading", "unmount"] as const)(
    "suppresses late completion after %s retires the form",
    async (transition) => {
      const pending = deferred<InquiryResult>();
      state.submit.mockReturnValueOnce(pending.promise);
      const view = show();
      fill();
      fireEvent.submit(form());
      if (transition === "account") {
        state.userId = accountB;
        state.email = emailB;
      }
      if (transition === "email") state.email = emailB;
      if (transition === "guest") state.userId = null;
      if (transition === "loading") state.loading = true;
      if (transition === "unmount") view.unmount();
      else
        view.rerender(
          view.view(
            transition === "source"
              ? { row: stock({ id: itemB }) }
              : transition === "close"
                ? { row: null }
                : {},
          ),
        );
      await settle(() => pending.resolve({ ok: true, id: inquiryId }));
      expect(state.submit).toHaveBeenCalledTimes(1);
      noFeedback();
    },
  );

  it("refuses captured stale submit, draft, cancel and frame-dismiss handlers in a new scope", () => {
    const view = show();
    fill();
    const submit = rawHandler(form(), "onSubmit");
    const change = rawHandler(screen.getByRole("textbox", { name: "Your name" }), "onChange");
    const cancel = rawHandler(screen.getByRole("button", { name: "Cancel" }), "onClick");
    const dismiss = rawHandler(screen.getByRole("dialog"), "onKeyDown");
    state.userId = accountB;
    state.email = emailB;
    view.rerender(view.view());
    act(() => {
      change();
      submit();
      cancel();
      dismiss();
    });
    expectFresh(emailB);
    expect(state.submit).not.toHaveBeenCalled();
    noFeedback();
  });

  it("does not let an old A error notify or unlock a new pending A submission after A-B-A", async () => {
    const old = deferred<InquiryResult>();
    const current = deferred<InquiryResult>();
    state.submit.mockReturnValueOnce(old.promise).mockReturnValueOnce(current.promise);
    const view = show();
    fill();
    const oldSubmit = rawHandler(form(), "onSubmit");
    fireEvent.submit(form());
    state.userId = accountB;
    state.email = emailB;
    view.rerender(view.view());
    state.userId = accountA;
    state.email = emailA;
    view.rerender(view.view());
    fill();
    const currentSubmit = rawHandler(form(), "onSubmit");
    act(() => {
      oldSubmit();
      currentSubmit();
    });
    expect(state.submit).toHaveBeenCalledTimes(2);
    await settle(() => old.reject(new Error("PRIVATE-OLD-CONTACT-ERROR")));
    noFeedback();
    expect(screen.getByRole("button", { name: "Sending…" })).toBeDisabled();
    act(() => {
      currentSubmit();
    });
    expect(state.submit).toHaveBeenCalledTimes(2);
    await settle(() => current.resolve({ ok: true, id: inquiryId }));
    expect(submitted).toHaveBeenCalledTimes(1);
    expect(state.success).toHaveBeenCalledTimes(1);
    expect(closed).toHaveBeenCalledTimes(1);
  });

  it("uses generic current failure feedback rather than private server details or success callbacks", async () => {
    state.submit.mockRejectedValueOnce(new Error("PRIVATE-SERVER-CONTACT-ERROR"));
    show();
    fill();
    fireEvent.submit(form());
    await waitFor(() => expect(state.error).toHaveBeenCalledExactlyOnceWith(genericError));
    expect(state.success).not.toHaveBeenCalled();
    expect(submitted).not.toHaveBeenCalled();
    expect(closed).not.toHaveBeenCalled();
    expect(screen.queryByText("PRIVATE-SERVER-CONTACT-ERROR")).not.toBeInTheDocument();
    expect(state.submit).toHaveBeenCalledTimes(1);
  });

  it.each(["unmount", "source-change"] as const)(
    "rechecks scope after onSubmitted synchronously commits %s",
    async (effect) => {
      const pending = deferred<InquiryResult>();
      state.submit.mockReturnValueOnce(pending.promise);
      const view = show();
      fill();
      submitted.mockImplementation(() => {
        if (effect === "unmount") view.unmount();
        else flushSync(() => view.rerender(view.view({ row: stock({ id: itemB }) })));
      });
      fireEvent.submit(form());
      await settle(() => pending.resolve({ ok: true, id: inquiryId }));
      expect(submitted).toHaveBeenCalledTimes(1);
      expect(state.success).not.toHaveBeenCalled();
      expect(state.error).not.toHaveBeenCalled();
      expect(closed).not.toHaveBeenCalled();
    },
  );

  it.each(["close", "source-change"] as const)(
    "keeps successful same-account tracking alive after ordinary %s and consumes the action once",
    async (transition) => {
      const view = show();
      fill();
      fireEvent.submit(form());
      await waitFor(() => expect(closed).toHaveBeenCalledTimes(1));
      const action = trackingAction();
      view.rerender(
        view.view(transition === "close" ? { row: null } : { row: stock({ id: itemB }) }),
      );
      expect(followTracking(action, 2)).toEqual({ href: "/parts/my-requests", assignments: 1 });
      expect(state.submit).toHaveBeenCalledTimes(1);
      expect(closed).toHaveBeenCalledTimes(1);
    },
  );

  it.each(["account", "email", "guest", "loading", "unmount", "A-B-A"] as const)(
    "retires a successful closed-dialog tracking action after %s",
    async (transition) => {
      const view = show();
      fill();
      fireEvent.submit(form());
      await waitFor(() => expect(closed).toHaveBeenCalledTimes(1));
      const action = trackingAction();
      view.rerender(view.view({ row: null }));
      if (transition === "account" || transition === "A-B-A") {
        state.userId = accountB;
        state.email = emailB;
      }
      if (transition === "email") state.email = emailB;
      if (transition === "guest") state.userId = null;
      if (transition === "loading") state.loading = true;
      if (transition === "unmount") view.unmount();
      else view.rerender(view.view({ row: null }));
      if (transition === "A-B-A") {
        state.userId = accountA;
        state.email = emailA;
        view.rerender(view.view({ row: null }));
      }
      if (transition === "loading") {
        state.loading = false;
        view.rerender(view.view({ row: null }));
      }
      expect(followTracking(action, 2)).toEqual({ href: "", assignments: 0 });
      expect(submitted).toHaveBeenCalledTimes(1);
      expect(closed).toHaveBeenCalledTimes(1);
    },
  );

  it("keeps the current inquiry and tracking action usable after StrictMode setup-cleanup replay", async () => {
    show({}, true);
    fill();
    fireEvent.submit(form());
    await waitFor(() => expect(submitted).toHaveBeenCalledTimes(1));
    expect(state.submit).toHaveBeenCalledTimes(1);
    expect(closed).toHaveBeenCalledTimes(1);
    expect(followTracking(trackingAction())).toEqual({
      href: "/parts/my-requests",
      assignments: 1,
    });
  });
});
