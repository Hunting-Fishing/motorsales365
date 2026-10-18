import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { mainCategoriesFor } from "@/data/inventory-taxonomy";
import { InventoryItemFormDialog } from "./inventory-item-form";

type SaveRequest = { data: Record<string, unknown> & { extra: Record<string, unknown> } };
const state = vi.hoisted(() => ({
  accountId: "" as string | null,
  loading: false,
  locations: vi.fn(),
  catalog: vi.fn(),
  save: vi.fn<(request: SaveRequest) => Promise<unknown>>(),
  success: vi.fn(),
  error: vi.fn(),
  planLimit: vi.fn(),
}));
vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => ({
    user: state.accountId ? { id: state.accountId } : null,
    loading: state.loading,
  }),
}));
vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock("@/lib/business-inventory.functions", () => ({ upsertBusinessInventoryItem: state.save }));
vi.mock("@/lib/parts-network-operations.functions", () => ({
  listBusinessPartsLocations: state.locations,
  getCanonicalCatalogMatches: state.catalog,
}));
vi.mock("sonner", () => ({ toast: { success: state.success, error: state.error } }));
vi.mock("@/lib/plan-limit-toast", () => ({ handlePlanLimitResult: state.planLimit }));
vi.mock("@/components/ui/dialog", async () => {
  const R = await import("react");
  const Open = R.createContext(false);
  return {
    Dialog: ({ open, children }: React.PropsWithChildren<{ open: boolean }>) => (
      <Open.Provider value={open}>{children}</Open.Provider>
    ),
    DialogContent: ({ children }: React.PropsWithChildren) =>
      R.useContext(Open) ? <section role="dialog">{children}</section> : null,
    DialogTitle: ({ children }: React.PropsWithChildren) => <h2>{children}</h2>,
    DialogDescription: ({ children }: React.PropsWithChildren) => <p>{children}</p>,
  };
});
vi.mock("@/components/ui/select", async () => {
  const R = await import("react");
  const Selection = R.createContext({ value: "", change: (_value: string) => {}, disabled: false });
  return {
    Select: ({
      value = "",
      onValueChange,
      disabled = false,
      children,
    }: React.PropsWithChildren<{
      value?: string;
      onValueChange: (value: string) => void;
      disabled?: boolean;
    }>) => (
      <Selection.Provider value={{ value, change: onValueChange, disabled }}>
        {children}
      </Selection.Provider>
    ),
    SelectTrigger: ({
      children,
      "aria-label": label,
    }: React.PropsWithChildren<{ "aria-label"?: string }>) => {
      const selection = R.useContext(Selection);
      return (
        <button type="button" role="combobox" aria-label={label} disabled={selection.disabled}>
          {children}
        </button>
      );
    },
    SelectValue: () => null,
    SelectContent: ({ children }: React.PropsWithChildren) => <div>{children}</div>,
    SelectItem: ({
      value,
      disabled,
      children,
    }: React.PropsWithChildren<{ value: string; disabled?: boolean }>) => {
      const selection = R.useContext(Selection);
      return (
        <button
          type="button"
          disabled={disabled || selection.disabled}
          onClick={() => selection.change(value)}
        >
          {children}
        </button>
      );
    },
  };
});

const accountA = "notes-account-a";
const accountB = "notes-account-b";
const businessA = "notes-business-a";
const businessB = "notes-business-b";
const itemA = "notes-item-a";
const itemB = "notes-item-b";
const saved = vi.fn();
const changed = vi.fn();
const clients: QueryClient[] = [];
const notesPlaceholder = "Enter any additional notes about this item";
type Props = React.ComponentProps<typeof InventoryItemFormDialog>;

function item(overrides: Record<string, unknown> = {}) {
  return {
    id: itemA,
    name: "Synthetic filter",
    sku: "SYN-NOTES",
    category: "Synthetic category",
    main_category: "Parts",
    manufacturer_part_number: "SYN-001",
    manufacturer: "Synthetic maker",
    supplier: "Synthetic supplier",
    brand: "Synthetic brand",
    cost: 120,
    price: 45,
    markup_percentage: 10,
    qty_on_hand: 4.25,
    reorder_at: 1.5,
    qty_on_hold: 0.5,
    qty_on_order: 2.5,
    notes: "Stored Notes A",
    ...overrides,
  };
}
function show(initial: Partial<Props> = {}) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  clients.push(client);
  const defaults: Props = {
    open: true,
    businessId: businessA,
    editing: item(),
    onSaved: saved,
    onOpenChange: changed,
    ...initial,
  };
  const view = (overrides: Partial<Props> = {}) => (
    <QueryClientProvider client={client}>
      <InventoryItemFormDialog {...defaults} {...overrides} />
    </QueryClientProvider>
  );
  return { ...render(view()), view, client };
}
function openNotes() {
  fireEvent.click(screen.getByRole("button", { name: "Additional" }));
  return screen.getByPlaceholderText(notesPlaceholder);
}
function writeNotes(value: string) {
  fireEvent.change(openNotes(), { target: { value } });
}
async function save(label = "Update Item") {
  fireEvent.click(screen.getByRole("button", { name: label }));
  await waitFor(() => expect(state.save).toHaveBeenCalledTimes(1));
  return state.save.mock.calls[0][0];
}
function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((yes) => {
    resolve = yes;
  });
  return { promise, resolve };
}
async function settle(work: () => void) {
  await act(async () => {
    work();
    await Promise.resolve();
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}
function rawClick(button: HTMLElement) {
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
    throw new Error("Missing synthetic React click handler");
  const handler = props.onClick;
  return () => handler({});
}

beforeEach(() => {
  state.accountId = accountA;
  state.loading = false;
  state.locations.mockReset().mockResolvedValue([]);
  state.catalog.mockReset().mockResolvedValue([]);
  state.save.mockReset().mockResolvedValue({ id: itemA });
  state.success.mockReset();
  state.error.mockReset();
  state.planLimit.mockReset().mockReturnValue(false);
  saved.mockReset();
  changed.mockReset();
});
afterEach(() => {
  cleanup();
  clients.splice(0).forEach((client) => client.clear());
  vi.restoreAllMocks();
});

// Real editor, React and QueryClient with synthetic transport/Auth and thin UI
// shells. These assertions are not a database persistence or authorization gate.
describe("inventory editor Notes contract", () => {
  it.each([
    ["multiline", "First line\nSecond line\n"],
    ["whitespace", "  \n\t  "],
    ["Unicode", "Paalaala: piyesa 🔧 — 日本語"],
    ["untrimmed", "  Keep leading and trailing spaces  "],
  ])("submits %s Notes exactly without trimming or coercing", async (_label, notes) => {
    show();
    expect(openNotes()).toHaveValue("Stored Notes A");
    fireEvent.change(screen.getByPlaceholderText(notesPlaceholder), { target: { value: notes } });
    const request = await save();
    expect(request.data.extra.notes).toBe(notes);
    await waitFor(() => expect(saved).toHaveBeenCalledTimes(1));
    expect(state.success).toHaveBeenCalledExactlyOnceWith("Item updated");
    expect(changed).toHaveBeenCalledExactlyOnceWith(false);
  });

  it("sends explicit null when existing Notes are cleared", async () => {
    show();
    writeNotes("");
    const request = await save();
    expect(Object.hasOwn(request.data.extra, "notes")).toBe(true);
    expect(request.data.extra.notes).toBeNull();
  });

  it.each([null, undefined])("loads %s stored Notes as an empty editable value", (notes) => {
    show({ editing: item({ notes }) });
    expect(openNotes()).toHaveValue("");
  });

  it("includes exact Notes on a new-item payload without an existing id", async () => {
    show({ editing: null });
    fireEvent.change(screen.getByPlaceholderText("Enter item name"), {
      target: { value: "New synthetic part" },
    });
    const category = mainCategoriesFor(undefined)[0];
    expect(category).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: category }));
    writeNotes("New item\nInternal note");
    const request = await save("Add Item");
    expect(request.data).toMatchObject({
      id: undefined,
      businessId: businessA,
      name: "New synthetic part",
      category,
      qty_on_hand: 0,
      extra: { notes: "New item\nInternal note" },
    });
    await waitFor(() => expect(state.success).toHaveBeenCalledWith("Item added"));
  });

  it("sends explicit null for an untouched new Notes field", async () => {
    show({ editing: null });
    fireEvent.change(screen.getByPlaceholderText("Enter item name"), {
      target: { value: "New synthetic part" },
    });
    fireEvent.click(screen.getByRole("button", { name: mainCategoriesFor(undefined)[0] }));
    const request = await save("Add Item");
    expect(request.data.extra.notes).toBeNull();
  });

  it("reopens from supplied stored Notes rather than retaining a later unsaved draft", async () => {
    const notes = "Saved note\nSecond line";
    const view = show();
    writeNotes(notes);
    await save();
    await waitFor(() => expect(saved).toHaveBeenCalledTimes(1));
    writeNotes("Discard this draft");
    view.rerender(view.view({ open: false }));
    expect(screen.queryByPlaceholderText(notesPlaceholder)).not.toBeInTheDocument();
    view.rerender(view.view({ editing: item({ notes }) }));
    expect(openNotes()).toHaveValue(notes);
    expect(screen.queryByDisplayValue("Discard this draft")).not.toBeInTheDocument();
  });

  it.each(["account", "business", "selection"] as const)(
    "resets Notes across a committed %s scope change",
    async (transition) => {
      const view = show();
      writeNotes("Private old draft");
      if (transition === "account") state.accountId = accountB;
      const overrides =
        transition === "business"
          ? { businessId: businessB, editing: item({ notes: "Current scope note" }) }
          : {
              editing: item({
                ...(transition === "selection" ? { id: itemB } : {}),
                notes: "Current scope note",
              }),
            };
      view.rerender(view.view(overrides));
      expect(openNotes()).toHaveValue("Current scope note");
      expect(screen.queryByDisplayValue("Private old draft")).not.toBeInTheDocument();
      const request = await save();
      expect(request.data.businessId).toBe(transition === "business" ? businessB : businessA);
      expect(request.data.id).toBe(transition === "selection" ? itemB : itemA);
      expect(request.data.extra.notes).toBe("Current scope note");
    },
  );

  it.each(["loading", "signout"] as const)(
    "tears down private Notes while Auth is %s and resets them on return",
    (transition) => {
      const view = show();
      writeNotes("Private pending draft");
      if (transition === "loading") state.loading = true;
      else state.accountId = null;
      view.rerender(view.view());
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(screen.queryByDisplayValue("Private pending draft")).not.toBeInTheDocument();
      state.loading = false;
      state.accountId = accountA;
      view.rerender(view.view());
      expect(openNotes()).toHaveValue("Stored Notes A");
      expect(state.save).not.toHaveBeenCalled();
    },
  );

  it("does not revive an old Notes save or raw submit after observed account A-B-A", async () => {
    const pending = deferred<unknown>();
    state.save.mockReturnValueOnce(pending.promise);
    const view = show();
    writeNotes("Old A submitted note");
    const oldSubmit = rawClick(screen.getByRole("button", { name: "Update Item" }));
    act(() => {
      void oldSubmit();
    });
    expect(state.save.mock.calls[0][0].data.extra.notes).toBe("Old A submitted note");
    state.accountId = accountB;
    view.rerender(view.view({ editing: item({ notes: "B note" }) }));
    expect(openNotes()).toHaveValue("B note");
    state.accountId = accountA;
    view.rerender(view.view());
    expect(openNotes()).toHaveValue("Stored Notes A");
    act(() => {
      void oldSubmit();
    });
    expect(state.save).toHaveBeenCalledTimes(1);
    await settle(() => pending.resolve({ id: itemA, notes: "Old A submitted note" }));
    expect(state.success).not.toHaveBeenCalled();
    expect(state.error).not.toHaveBeenCalled();
    expect(saved).not.toHaveBeenCalled();
    expect(changed).not.toHaveBeenCalled();
    expect(openNotes()).toHaveValue("Stored Notes A");
    writeNotes("Fresh A note");
    fireEvent.click(screen.getByRole("button", { name: "Update Item" }));
    await waitFor(() => expect(saved).toHaveBeenCalledTimes(1));
    expect(state.save).toHaveBeenCalledTimes(2);
    expect(state.save.mock.calls[1][0].data.extra.notes).toBe("Fresh A note");
  });

  it("keeps restricted cost fields omitted while still submitting Notes", async () => {
    show({ editing: item({ cost_restricted: true }) });
    writeNotes("Member-visible internal note");
    const request = await save();
    expect(request.data.cost).toBeUndefined();
    expect(Object.hasOwn(request.data.extra, "supplier")).toBe(false);
    expect(Object.hasOwn(request.data.extra, "markup_percentage")).toBe(false);
    expect(request.data.extra.notes).toBe("Member-visible internal note");
    expect(request.data.qty_on_hand).toBe(4.25);
  });

  it("preserves every existing save binding and numeric conversion beside Notes", async () => {
    show();
    writeNotes("Only Notes changed\n  Keep spacing  ");
    const request = await save();
    expect(request).toEqual({
      data: {
        id: itemA,
        businessId: businessA,
        name: "Synthetic filter",
        sku: "SYN-NOTES",
        category: "Synthetic category",
        brand: "Synthetic brand",
        catalog_part_id: null,
        unit: "pc",
        qty_on_hand: 4.25,
        reorder_at: 1.5,
        cost: 120,
        price: 45,
        location: null,
        location_id: null,
        network_visible: true,
        extra: {
          barcode: null,
          manufacturer_part_number: "SYN-001",
          main_category: "Parts",
          status: "active",
          manufacturer: "Synthetic maker",
          supplier: "Synthetic supplier",
          description: null,
          notes: "Only Notes changed\n  Keep spacing  ",
          markup_percentage: 10,
          date_purchased: null,
          last_price_update: null,
          qty_on_hold: 0.5,
          qty_on_order: 2.5,
          min_stock_level: null,
          max_stock_level: null,
          weight_lbs: null,
          dimensions: null,
          color: null,
          material: null,
          model_year: null,
          oem_part_number: null,
          warranty_period: null,
          universal_part: false,
          tax_rate: null,
          environmental_fee: null,
          core_charge: null,
          hazmat_fee: null,
          tax_exempt: false,
          date_last_ordered: null,
          date_last_used: null,
          web_links: [],
        },
      },
    });
  });
});
