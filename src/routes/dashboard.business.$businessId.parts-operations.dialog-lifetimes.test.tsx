import React, { type ComponentType, type ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Route } from "./dashboard.business.$businessId.parts-operations";

type Kind = "receive" | "exception" | "return" | "warranty" | "installation" | "location";
type WriteResult = {
  status: string;
  exception_number: string;
  return_number: string;
  claim_number: string;
  warranty_ends_at: string | null;
};
type Submit = (event: React.FormEvent) => void;
type Field = { change: (value: string) => void };
const state = vi.hoisted(() => ({
  account: "account-a" as string | null,
  loading: false,
  business: "business-a",
  operations: vi.fn(),
  writes: {
    receive: vi.fn<(input: unknown) => Promise<WriteResult>>(),
    exception: vi.fn<(input: unknown) => Promise<WriteResult>>(),
    return: vi.fn<(input: unknown) => Promise<WriteResult>>(),
    warranty: vi.fn<(input: unknown) => Promise<WriteResult>>(),
    installation: vi.fn<(input: unknown) => Promise<WriteResult>>(),
    location: vi.fn<(input: unknown) => Promise<WriteResult>>(),
  },
  transition: vi.fn(),
  success: vi.fn(),
  error: vi.fn(),
  frames: [] as Array<(open: boolean) => void>,
  submits: [] as Submit[],
  cancels: [] as Array<() => void>,
  fields: [] as Field[],
  selects: [] as Array<(value: string) => void>,
}));
vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => ({ user: state.account ? { id: state.account } : null, loading: state.loading }),
}));
vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: unknown) => ({ options }),
  useParams: () => ({ businessId: state.business }),
  Link: ({ to, children }: { to: string; children: ReactNode }) => <a href={to}>{children}</a>,
}));
vi.mock("@/lib/parts-network-operations.functions", () => ({
  listPartsOperations: state.operations,
  receivePartsNetworkOrder: state.writes.receive,
  createPartsReceivingException: state.writes.exception,
  createPartsReturn: state.writes.return,
  createPartsWarrantyClaim: state.writes.warranty,
  recordInstalledComponent: state.writes.installation,
  upsertBusinessPartsLocation: state.writes.location,
  transitionPartsNetworkOrder: state.transition,
  transitionPartsReceivingException: state.transition,
  transitionPartsReturn: state.transition,
  transitionPartsWarrantyClaim: state.transition,
}));
vi.mock("sonner", () => ({ toast: { success: state.success, error: state.error } }));
vi.mock("@/components/ui/dialog", () => ({
  Dialog: ({
    open,
    onOpenChange,
    children,
  }: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    children: ReactNode;
  }) => {
    if (!open) return null;
    state.frames.push(onOpenChange);
    return (
      <section role="dialog" aria-label="Synthetic Parts operations dialog">
        {children}
      </section>
    );
  },
  DialogContent: ({ children }: { children: ReactNode }) => {
    React.Children.forEach(children, (child) => {
      if (
        React.isValidElement<{ onSubmit?: Submit }>(child) &&
        child.type === "form" &&
        child.props.onSubmit
      )
        state.submits.push(child.props.onSubmit);
    });
    return <div>{children}</div>;
  },
  DialogFooter: ({ children }: { children: ReactNode }) => {
    React.Children.forEach(children, (child) => {
      if (
        React.isValidElement<{ children?: ReactNode; onClick?: () => void }>(child) &&
        child.props.children === "Cancel" &&
        child.props.onClick
      )
        state.cancels.push(child.props.onClick);
    });
    return <div>{children}</div>;
  },
  DialogHeader: ({ children }: { children: ReactNode }) => <header>{children}</header>,
  DialogTitle: ({ children }: { children: ReactNode }) => <h2>{children}</h2>,
  DialogDescription: ({ children }: { children: ReactNode }) => <p>{children}</p>,
}));
vi.mock("@/components/ui/select", () => ({
  Select: ({
    value,
    onValueChange,
    children,
  }: {
    value: string;
    onValueChange: (value: string) => void;
    children: ReactNode;
  }) => {
    state.selects.push(onValueChange);
    return (
      <select
        aria-label="Synthetic dialog choice"
        value={value}
        onChange={(event) => onValueChange(event.target.value)}
      >
        <option value="" />
        {children}
      </select>
    );
  },
  SelectTrigger: () => null,
  SelectValue: () => null,
  SelectContent: ({ children }: { children: ReactNode }) => <>{children}</>,
  SelectItem: ({ value, children }: { value: string; children: ReactNode }) => (
    <option value={value}>{children}</option>
  ),
}));
vi.mock("@/components/ui/input", () => ({
  Input: (props: React.InputHTMLAttributes<HTMLInputElement>) => {
    if (props.onChange)
      state.fields.push({
        change: (value) =>
          props.onChange!({ target: { value } } as React.ChangeEvent<HTMLInputElement>),
      });
    return <input {...props} />;
  },
}));
vi.mock("@/components/ui/textarea", () => ({
  Textarea: (props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) => {
    if (props.onChange)
      state.fields.push({
        change: (value) =>
          props.onChange!({ target: { value } } as React.ChangeEvent<HTMLTextAreaElement>),
      });
    return <textarea {...props} />;
  },
}));
vi.mock("@/components/ui/tabs", () => ({
  Tabs: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  TabsList: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  TabsTrigger: ({ children }: { children: ReactNode }) => <span>{children}</span>,
  TabsContent: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));

const Page = Route.options.component as ComponentType;
const kinds: Kind[] = ["receive", "exception", "return", "warranty", "installation", "location"];
const clients: QueryClient[] = [];
const openLabels: Record<Kind, string> = {
  receive: "Receive items",
  exception: "Report discrepancy",
  return: "Return",
  warranty: "Warranty",
  installation: "Record installation",
  location: "Add location",
};
const errorLabels: Record<Kind, string> = {
  receive: "Could not confirm the receipt. Check Parts Operations before trying again.",
  exception:
    "Could not confirm the discrepancy report. Check Parts Operations before trying again.",
  return: "Could not confirm the return. Check Parts Operations before trying again.",
  warranty: "Could not confirm the warranty claim. Check Parts Operations before trying again.",
  installation: "Could not confirm the installation. Check Parts Operations before trying again.",
  location: "Could not confirm the location. Check Parts Operations before trying again.",
};
function result(): WriteResult {
  return {
    status: "received",
    exception_number: "RX-SYNTHETIC",
    return_number: "RET-SYNTHETIC",
    claim_number: "WAR-SYNTHETIC",
    warranty_ends_at: null,
  };
}
function operations(label = "A") {
  return {
    orders: [
      {
        id: `order-${label}`,
        order_number: `PO-${label}`,
        order_kind: "purchase",
        status: "partially_received",
        requester_business_id: state.business,
        supplier_business_id: "supplier-business",
        work_order_id: `work-${label}`,
        requester: { name: "Synthetic requester" },
        supplier: { name: "Synthetic supplier" },
        total: 60,
        created_at: "2026-10-18T00:00:00.000Z",
        parts_order_events: [],
        parts_order_lines: [
          {
            id: `line-${label}`,
            order_id: `order-${label}`,
            name_snapshot: `PRIVATE-PART-${label}`,
            part_number_snapshot: "SYN-PN",
            sku_snapshot: "SYN-SKU",
            requested_quantity: 5,
            accepted_quantity: 5,
            received_quantity: 2,
            unit_price: 12,
            line_total: 60,
            warranty_months_snapshot: 12,
          },
        ],
      },
    ],
    returns: [],
    warranties: [],
    receivingExceptions: [],
    locations: [],
  };
}
function key() {
  return ["parts-operations", "account-a", "business-a"];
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
  return { ...render(view()), view, client };
}
async function loaded(label = "A") {
  await waitFor(() => expect(screen.getByText(`PO-${label}`)).toBeInTheDocument());
}
async function open(kind: Kind) {
  fireEvent.click(screen.getByRole("button", { name: openLabels[kind] }));
  return await screen.findByRole("dialog");
}
function change(element: HTMLElement | null, value: string) {
  if (!element) throw new Error("Missing synthetic dialog field.");
  fireEvent.change(element, { target: { value } });
}
function fill(kind: Kind, dialog: HTMLElement) {
  const ui = within(dialog);
  if (kind !== "receive" && kind !== "location") change(ui.getAllByRole("combobox")[0], "line-A");
  if (kind === "receive") {
    change(ui.getByRole("spinbutton"), "2.5");
    change(
      ui.getByPlaceholderText("Package condition, discrepancy, bin location…"),
      "  receipt condition  ",
    );
    change(ui.getByPlaceholderText("Waybill, DR, courier, or transfer slip"), "  DR-SYN  ");
    change(ui.getByPlaceholderText("Receiver, counter, or inspection note"), "  receipt note  ");
  } else if (kind === "exception") {
    change(ui.getAllByRole("combobox")[1], "incorrect");
    change(ui.getByRole("spinbutton"), "2.5");
    change(ui.getByRole("textbox"), "  synthetic inspection details  ");
  } else if (kind === "return") {
    change(ui.getByRole("spinbutton"), "1.5");
    change(ui.getAllByRole("combobox")[1], "defective");
    change(ui.getAllByRole("combobox")[2], "credit");
    change(ui.getByRole("textbox"), "  synthetic return note  ");
  } else if (kind === "warranty") {
    change(
      ui.getByPlaceholderText("Symptoms, diagnosis, and when the failure began"),
      "  synthetic warranty issue  ",
    );
    change(dialog.querySelector('input[type="date"]'), "2026-10-18");
    change(ui.getByRole("spinbutton"), "123.5");
  } else if (kind === "installation") {
    const numbers = ui.getAllByRole("spinbutton");
    change(numbers[0], "1.5");
    change(numbers[1], "456.5");
    change(ui.getByPlaceholderText("Front left, engine bay"), "  front left  ");
    const texts = ui.getAllByRole("textbox");
    change(texts[1], "  SERIAL-SYN  ");
    change(texts[2], "  synthetic install note  ");
  } else {
    const texts = ui.getAllByRole("textbox");
    [
      "syn-01",
      "Synthetic warehouse",
      "Synthetic address",
      "Synthetic barangay",
      "Synthetic city",
      "Synthetic province",
      "Synthetic region",
      "  synthetic pickup note  ",
    ].forEach((value, index) => change(texts[index], value));
    change(ui.getByRole("combobox"), "warehouse");
  }
}
function payload(kind: Kind) {
  const byKind = {
    receive: {
      orderId: "order-A",
      lines: [
        {
          order_line_id: "line-A",
          quantity: 2.5,
          condition: "accepted",
          notes: "receipt condition",
        },
      ],
      note: "receipt note",
      deliveryReference: "DR-SYN",
    },
    exception: {
      orderId: "order-A",
      orderLineId: "line-A",
      exceptionType: "incorrect",
      affectedQuantity: 2.5,
      description: "  synthetic inspection details  ",
    },
    return: {
      orderId: "order-A",
      reasonCode: "defective",
      resolution: "credit",
      note: "  synthetic return note  ",
      lines: [
        { order_line_id: "line-A", quantity: 1.5, condition_notes: "  synthetic return note  " },
      ],
    },
    warranty: {
      businessId: "business-a",
      orderLineId: "line-A",
      issue: "  synthetic warranty issue  ",
      failureDate: "2026-10-18",
      odometerKm: 123.5,
    },
    installation: {
      businessId: "business-a",
      orderLineId: "line-A",
      workOrderId: "work-A",
      quantity: 1.5,
      position: "  front left  ",
      serialNumber: "  SERIAL-SYN  ",
      odometerKm: 456.5,
      notes: "  synthetic install note  ",
    },
    location: {
      businessId: "business-a",
      code: "SYN-01",
      name: "Synthetic warehouse",
      locationType: "warehouse",
      addressLine: "Synthetic address",
      barangay: "Synthetic barangay",
      city: "Synthetic city",
      province: "Synthetic province",
      region: "Synthetic region",
      postalCode: "",
      pickupNotes: "  synthetic pickup note  ",
      networkVisible: true,
      active: true,
    },
  };
  return { data: byKind[kind] };
}
function rawSubmit() {
  const value = state.submits.at(-1);
  if (!value) throw new Error("Missing synthetic raw submit.");
  return value;
}
function submit(handler = rawSubmit()) {
  handler({ preventDefault: vi.fn() } as unknown as React.FormEvent);
}
async function settle(work: () => void = () => {}) {
  await act(async () => {
    work();
    await Promise.resolve();
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}
function noWrites() {
  for (const write of Object.values(state.writes)) expect(write).not.toHaveBeenCalled();
}
function expectDefaults(kind: Kind, dialog: HTMLElement) {
  const ui = within(dialog);
  for (const text of ui.queryAllByRole("textbox")) expect(text).toHaveValue("");
  const choices: Record<Kind, string[]> = {
    receive: [],
    exception: ["", "damaged"],
    return: ["", "incorrect_part", "replacement"],
    warranty: [""],
    installation: [""],
    location: ["store"],
  };
  expect(
    ui.queryAllByRole("combobox").map((choice) => (choice as HTMLSelectElement).value),
  ).toEqual(choices[kind]);
  const numbers = ui.queryAllByRole("spinbutton");
  if (kind === "receive") expect(numbers[0]).toHaveValue(3);
  else if (kind === "exception" || kind === "return" || kind === "installation")
    expect(numbers[0]).toHaveValue(1);
  if (kind === "warranty") {
    expect(numbers[0]).toHaveValue(null);
    expect(dialog.querySelector('input[type="date"]')).toHaveValue("");
  }
  if (kind === "installation") expect(numbers[1]).toHaveValue(null);
}

beforeEach(() => {
  state.account = "account-a";
  state.loading = false;
  state.business = "business-a";
  state.operations
    .mockReset()
    .mockImplementation(async () => operations(state.account === "account-b" ? "B" : "A"));
  for (const write of Object.values(state.writes))
    write.mockReset().mockImplementation(async () => result());
  state.transition.mockReset();
  state.success.mockReset();
  state.error.mockReset();
  state.frames = [];
  state.submits = [];
  state.cancels = [];
  state.fields = [];
  state.selects = [];
});
afterEach(() => {
  cleanup();
  clients.splice(0).forEach((client) => client.clear());
  vi.restoreAllMocks();
});

// Real route/dialog functions, React, action-scope helper and QueryClient.
// Thin UI shells retain raw callbacks/values/disabled behavior. All commerce,
// Auth and list transports are synthetic; these guards cannot cancel a server
// write, establish native authority or reconcile an ambiguous completed write.
describe("Parts Operations dialog private lifetimes", () => {
  it.each(kinds)(
    "preserves the complete original %s writer DTO and numeric/trim conversions",
    async (kind) => {
      const view = show();
      await loaded();
      const dialog = await open(kind);
      fill(kind, dialog);
      act(() => {
        submit();
      });
      await waitFor(() => expect(state.writes[kind]).toHaveBeenCalledTimes(1));
      expect(state.writes[kind]).toHaveBeenCalledWith(payload(kind));
      await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
      expect(state.success).toHaveBeenCalledTimes(1);
      expect(state.error).not.toHaveBeenCalled();
      expect(view.client.getQueryData(key())).toBeDefined();
    },
  );

  it.each(kinds)(
    "single-flights synchronous raw %s submits before React can disable the button",
    async (kind) => {
      const pending = deferred<WriteResult>();
      state.writes[kind].mockReturnValueOnce(pending.promise);
      show();
      await loaded();
      fill(kind, await open(kind));
      const handler = rawSubmit();
      act(() => {
        submit(handler);
        submit(handler);
      });
      expect(state.writes[kind]).toHaveBeenCalledTimes(1);
      expect(state.success).not.toHaveBeenCalled();
      await settle(() => pending.resolve(result()));
      await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
      expect(state.success).toHaveBeenCalledTimes(1);
    },
  );

  it.each(kinds)(
    "uses generic current %s failure feedback and unlocks for an explicit later submit",
    async (kind) => {
      state.writes[kind].mockRejectedValueOnce(new Error(`PRIVATE-${kind}-WRITER-ERROR`));
      show();
      await loaded();
      fill(kind, await open(kind));
      act(() => {
        submit();
      });
      await waitFor(() => expect(state.error).toHaveBeenCalledWith(errorLabels[kind]));
      expect(state.error).toHaveBeenCalledTimes(1);
      expect(state.success).not.toHaveBeenCalled();
      expect(screen.getByRole("dialog")).toBeInTheDocument();
      expect(JSON.stringify(state.error.mock.calls)).not.toContain(`PRIVATE-${kind}-WRITER-ERROR`);
      act(() => {
        submit();
      });
      await waitFor(() => expect(state.writes[kind]).toHaveBeenCalledTimes(2));
      await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
      expect(state.success).toHaveBeenCalledTimes(1);
    },
  );

  it.each(
    kinds.flatMap((kind) => (["resolve", "reject"] as const).map((outcome) => ({ kind, outcome }))),
  )("ignores a late $kind $outcome after account A-B-A", async ({ kind, outcome }) => {
    const pending = deferred<WriteResult>();
    state.writes[kind].mockReturnValueOnce(pending.promise);
    const view = show();
    await loaded();
    fill(kind, await open(kind));
    act(() => {
      submit();
    });
    expect(state.writes[kind]).toHaveBeenCalledTimes(1);
    const invalidate = vi.spyOn(view.client, "invalidateQueries");
    state.account = "account-b";
    view.rerender(view.view());
    await loaded("B");
    state.account = "account-a";
    view.rerender(view.view());
    await loaded();
    await settle(() => {
      if (outcome === "resolve") pending.resolve(result());
      else pending.reject(new Error("PRIVATE-RETIRED-WRITER-ERROR"));
    });
    expect(state.success).not.toHaveBeenCalled();
    expect(state.error).not.toHaveBeenCalled();
    expect(invalidate).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(state.writes[kind]).toHaveBeenCalledTimes(1);
  });

  it.each(kinds)(
    "blocks captured %s fields, selectors, submit, cancel and frame dismissal after exact invalidation",
    async (kind) => {
      const view = show();
      await loaded();
      fill(kind, await open(kind));
      const handler = rawSubmit();
      const fields = [...state.fields];
      const selects = [...state.selects];
      const frame = state.frames.at(-1)!;
      const cancel = state.cancels.at(-1)!;
      act(() => {
        void view.client.invalidateQueries({ queryKey: key(), exact: true, refetchType: "none" });
        for (const field of fields) field.change("PRIVATE-STALE-DRAFT");
        for (const select of selects) select("line-A");
        submit(handler);
        cancel();
        frame(false);
      });
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      noWrites();
      expect(state.success).not.toHaveBeenCalled();
      expect(state.error).not.toHaveBeenCalled();
      fireEvent.click(screen.getByRole("button", { name: "Retry" }));
      await loaded();
      const reopened = await open(kind);
      expectDefaults(kind, reopened);
      expect(reopened).not.toHaveTextContent("PRIVATE-STALE-DRAFT");
    },
  );

  it.each(["exception", "return", "warranty", "installation"] as const)(
    "rejects a raw foreign-order line selection before the %s writer",
    async (kind) => {
      show();
      await loaded();
      const dialog = await open(kind);
      const choiceCount = kind === "exception" ? 2 : kind === "return" ? 3 : 1;
      const selector = state.selects.at(-choiceCount)!;
      act(() => {
        selector("foreign-order-line");
      });
      act(() => {
        submit();
      });
      noWrites();
      expect(state.error).not.toHaveBeenCalled();
      expect(state.success).not.toHaveBeenCalled();
      fill(kind, dialog);
      act(() => {
        submit();
      });
      await waitFor(() => expect(state.writes[kind]).toHaveBeenCalledWith(payload(kind)));
    },
  );

  it.each(kinds)(
    "resets every %s draft after ordinary close and reopen within the same account/order",
    async (kind) => {
      show();
      await loaded();
      fill(kind, await open(kind));
      act(() => {
        state.frames.at(-1)!(false);
      });
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expectDefaults(kind, await open(kind));
      noWrites();
    },
  );

  it("suppresses old receive validation feedback after its exact read retires", async () => {
    const view = show();
    await loaded();
    const dialog = await open("receive");
    change(within(dialog).getByRole("spinbutton"), "0");
    const handler = rawSubmit();
    act(() => {
      void view.client.invalidateQueries({ queryKey: key(), exact: true, refetchType: "none" });
      submit(handler);
    });
    noWrites();
    expect(state.error).not.toHaveBeenCalled();
    expect(state.success).not.toHaveBeenCalled();
  });

  it.each([
    { kind: "return", mode: "different", target: "a different observed order" },
    { kind: "warranty", mode: "different", target: "a different observed order" },
    {
      kind: "return",
      mode: "replacement",
      target: "a replaced line snapshot under the same order ID",
    },
    {
      kind: "warranty",
      mode: "replacement",
      target: "a replaced line snapshot under the same order ID",
    },
    { kind: "return", mode: "aba", target: "a fresh observed order A after A-B-A" },
    { kind: "warranty", mode: "aba", target: "a fresh observed order A after A-B-A" },
  ] as const)("binds $kind dialog to $target", async ({ kind, mode }) => {
    const view = show();
    await loaded();
    fill(kind, await open(kind));
    const capture = () => ({
      submit: rawSubmit(),
      fields: [...state.fields],
      selects: [...state.selects],
      cancel: state.cancels.at(-1)!,
      frame: state.frames.at(-1)!,
    });
    const retired = [capture()];
    const invalidate = vi.spyOn(view.client, "invalidateQueries");
    const observe = async (snapshot: ReturnType<typeof operations>) => {
      act(() => {
        view.client.setQueryData(key(), snapshot);
      });
      await waitFor(() =>
        expect(
          screen.getByText(snapshot.orders[0].parts_order_lines[0].name_snapshot),
        ).toBeInTheDocument(),
      );
      await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
      expect(view.client.getQueryData(key())).toBe(snapshot);
    };
    const fillCurrent = (dialog: HTMLElement, lineId: string, marker: string) => {
      const ui = within(dialog);
      change(ui.getAllByRole("combobox")[0], lineId);
      if (kind === "return") {
        change(ui.getByRole("spinbutton"), "1.75");
        change(ui.getAllByRole("combobox")[1], "defective");
        change(ui.getAllByRole("combobox")[2], "credit");
        change(ui.getByRole("textbox"), `  current return ${marker}  `);
      } else {
        change(
          ui.getByPlaceholderText("Symptoms, diagnosis, and when the failure began"),
          `  current warranty ${marker}  `,
        );
        change(dialog.querySelector('input[type="date"]'), "2026-10-19");
        change(ui.getByRole("spinbutton"), "321.75");
      }
    };
    let snapshot = operations("B");
    if (mode === "replacement") {
      const original = operations();
      const replacement = operations("A-REPLACED").orders[0].parts_order_lines[0];
      snapshot = {
        ...original,
        orders: [
          {
            ...original.orders[0],
            parts_order_lines: [{ ...replacement, order_id: original.orders[0].id }],
          },
        ],
      };
    }
    await observe(snapshot);
    if (mode === "aba") {
      const observedB = await open(kind);
      expectDefaults(kind, observedB);
      expect(within(observedB).getAllByRole("combobox")[0].querySelectorAll("option")).toHaveLength(
        2,
      );
      expect(within(observedB).getAllByRole("combobox")[0]).toHaveTextContent("PRIVATE-PART-B");
      fillCurrent(observedB, "line-B", "B-DRAFT");
      retired.push(capture());
      snapshot = operations();
      await observe(snapshot);
    }
    const currentOrder = snapshot.orders[0];
    const currentLine = currentOrder.parts_order_lines[0];
    const currentDialog = await open(kind);
    expectDefaults(kind, currentDialog);
    const currentChoice = within(currentDialog).getAllByRole("combobox")[0];
    expect(Array.from(currentChoice.querySelectorAll("option"), (option) => option.value)).toEqual([
      "",
      currentLine.id,
    ]);
    expect(currentChoice).toHaveTextContent(currentLine.name_snapshot);
    if (currentLine.id !== "line-A")
      expect(within(currentDialog).queryByText(/PRIVATE-PART-A(?:\s|$)/)).not.toBeInTheDocument();
    const listCalls = state.operations.mock.calls.length;
    act(() => {
      for (const old of retired) {
        for (const field of old.fields) field.change("PRIVATE-STALE-ORDER-DRAFT");
        for (const select of old.selects) select("line-A");
        submit(old.submit);
        old.cancel();
        old.frame(false);
      }
    });
    await settle();
    noWrites();
    expect(state.success).not.toHaveBeenCalled();
    expect(state.error).not.toHaveBeenCalled();
    expect(invalidate).not.toHaveBeenCalled();
    expect(state.operations).toHaveBeenCalledTimes(listCalls);
    expect(screen.getByRole("dialog")).toBe(currentDialog);
    expectDefaults(kind, currentDialog);
    expect(currentDialog).not.toHaveTextContent("PRIVATE-STALE-ORDER-DRAFT");
    expect(Array.from(currentChoice.querySelectorAll("option"), (option) => option.value)).toEqual([
      "",
      currentLine.id,
    ]);
    fillCurrent(currentDialog, currentLine.id, mode);
    act(() => {
      submit();
    });
    const expected =
      kind === "return"
        ? {
            data: {
              orderId: currentOrder.id,
              reasonCode: "defective",
              resolution: "credit",
              note: `  current return ${mode}  `,
              lines: [
                {
                  order_line_id: currentLine.id,
                  quantity: 1.75,
                  condition_notes: `  current return ${mode}  `,
                },
              ],
            },
          }
        : {
            data: {
              businessId: "business-a",
              orderLineId: currentLine.id,
              issue: `  current warranty ${mode}  `,
              failureDate: "2026-10-19",
              odometerKm: 321.75,
            },
          };
    await waitFor(() => expect(state.writes[kind]).toHaveBeenCalledTimes(1));
    expect(state.writes[kind]).toHaveBeenCalledWith(expected);
    await waitFor(() => expect(invalidate).toHaveBeenCalledTimes(3));
    expect(state.success).toHaveBeenCalledTimes(1);
    expect(state.error).not.toHaveBeenCalled();
  });
});
