import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { InventoryItemFormDialog } from "./inventory-item-form";

type LocationRequest = { data: { businessId: string }; signal?: AbortSignal };
type CatalogRequest = { data: { query: string; limit: number }; signal?: AbortSignal };
type SaveRequest = { data: Record<string, unknown> & { extra: Record<string, unknown> } };
type Props = React.ComponentProps<typeof InventoryItemFormDialog>;
const state = vi.hoisted(() => ({
  locations: vi.fn<(request: LocationRequest) => Promise<unknown[]>>(),
  catalog: vi.fn<(request: CatalogRequest) => Promise<unknown[]>>(),
  save: vi.fn<(request: SaveRequest) => Promise<unknown>>(),
  success: vi.fn(),
  error: vi.fn(),
  planLimit: vi.fn(),
}));
vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => ({ user: { id: "synthetic-accessibility-account" }, loading: false }),
}));
vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock("@/lib/business-inventory.functions", () => ({ upsertBusinessInventoryItem: state.save }));
vi.mock("@/lib/parts-network-operations.functions", () => ({
  listBusinessPartsLocations: state.locations,
  getCanonicalCatalogMatches: state.catalog,
}));
vi.mock("sonner", () => ({ toast: { success: state.success, error: state.error } }));
vi.mock("@/lib/plan-limit-toast", () => ({ handlePlanLimitResult: state.planLimit }));

const businessId = "synthetic-accessibility-business";
const description = "Complete all sections for comprehensive inventory management";
const clients: QueryClient[] = [];
const scrollDescriptor = Object.getOwnPropertyDescriptor(Element.prototype, "scrollIntoView");
const saved = vi.fn();
const changed = vi.fn();
const fieldsBySection = {
  "Basic Info": [
    "Item Name *",
    "SKU / Part Number",
    "Barcode",
    "Manufacturer Part Number",
    "Canonical catalogue match",
    "Main Category *",
    "Status",
    "Manufacturer",
    "Supplier",
    "Brand",
    "Sub-category",
    "Description",
  ],
  Pricing: [
    "Total Cost (All Units)",
    "Sell Price Per Unit",
    "Markup Percentage",
    "Cost Per Unit",
    "Total Inventory Value",
    "Date Purchased",
    "Last Price Update",
  ],
  Inventory: [
    "Current Quantity",
    "Reorder Point",
    "Measurement Unit",
    "Network location",
    "Shelf / bin",
    "On Hold",
    "On Order",
    "Minimum Stock Level",
    "Maximum Stock Level",
  ],
  Details: [
    "Weight (lbs)",
    "Dimensions",
    "Color",
    "Material",
    "Model Year",
    "OEM Part Number",
    "Warranty Period",
  ],
  "Tax & Fees": ["Tax Rate (%)", "Environmental Fee", "Core Charge", "Hazmat Fee"],
  Additional: ["Date Last Ordered", "Date Last Used", "Notes"],
} as const;
type Section = keyof typeof fieldsBySection;
const sections = Object.keys(fieldsBySection) as Section[];
const switches = [
  { section: "Inventory", name: "Show in network stock feed", initial: true },
  { section: "Details", name: "Universal Part (fits multiple vehicles)", initial: false },
  { section: "Tax & Fees", name: "Tax Exempt Item", initial: false },
] as const;

function item(overrides: Record<string, unknown> = {}) {
  return {
    id: "synthetic-accessibility-item",
    name: "Synthetic inventory item",
    sku: "SYN-ACCESS",
    manufacturer_part_number: "SYN-001",
    main_category: "Filters",
    category: "Oil",
    status: "active",
    cost: 120,
    supplier: "Synthetic supplier",
    markup_percentage: 10,
    price: 45,
    qty_on_hand: 4,
    qty_on_hold: 0,
    qty_on_order: 0,
    notes: "Original synthetic Notes",
    web_links: [],
    ...overrides,
  };
}
function client() {
  const result = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  clients.push(result);
  return result;
}
function show(overrides: Partial<Props> = {}) {
  const queryClient = client();
  const initial: Props = {
    open: true,
    onOpenChange: changed,
    onSaved: saved,
    businessId,
    businessKind: "repair_shop",
    editing: item(),
    ...overrides,
  };
  const ui = (patch: Partial<Props> = {}) => (
    <QueryClientProvider client={queryClient}>
      <InventoryItemFormDialog {...initial} {...patch} />
    </QueryClientProvider>
  );
  const view = render(ui());
  return {
    ...view,
    rerenderForm: (patch: Partial<Props>) => view.rerender(ui(patch)),
    queryClient,
  };
}
function dialog() {
  return screen.getByRole("dialog");
}
function section(name: Section, container = dialog()) {
  fireEvent.click(within(container).getByRole("button", { name }));
}
function normalized(text: string | null) {
  return (text ?? "").replace(/\s+/g, " ").trim();
}
function associated(name: string, container = dialog(), accessible = true) {
  const labels = Array.from(container.querySelectorAll("label"));
  const label = labels.find((candidate) => normalized(candidate.textContent) === name);
  expect(label).toBeInstanceOf(HTMLLabelElement);
  if (!label) throw new Error(`Missing real label: ${name}`);
  expect(label.htmlFor).not.toBe("");
  const control = document.getElementById(label.htmlFor);
  expect(control).not.toBeNull();
  if (!control) throw new Error(`Missing associated control: ${name}`);
  expect(container.contains(control)).toBe(true);
  expect(["INPUT", "TEXTAREA", "BUTTON"]).toContain(control.tagName);
  expect(label.control).toBe(control);
  expect(within(container).getByLabelText(name)).toBe(control);
  expect(Array.from(Reflect.get(control, "labels") as NodeListOf<HTMLLabelElement>)).toContain(
    label,
  );
  if (accessible) expect(control).toHaveAccessibleName(name);
  return control;
}
function sectionIds(name: Section, container = dialog(), accessible = true) {
  return fieldsBySection[name].map((label) => associated(label, container, accessible).id);
}
function switchControl(name: string, container = dialog(), accessible = true) {
  const control = associated(name, container, accessible);
  expect(control).toHaveAttribute("role", "switch");
  return control;
}
async function choose(control: HTMLElement, optionName: string) {
  fireEvent.keyDown(control, { key: "ArrowDown" });
  const option = await screen.findByRole("option", { name: optionName });
  fireEvent.keyDown(option, { key: "Enter" });
  await waitFor(() => expect(screen.queryByRole("listbox")).not.toBeInTheDocument());
}
function collectIds() {
  const result: Record<string, string> = {};
  for (const name of sections) {
    section(name);
    fieldsBySection[name].forEach((label) => {
      result[label] = associated(label).id;
    });
    const toggle = switches.find((entry) => entry.section === name);
    if (toggle) result[toggle.name] = switchControl(toggle.name).id;
  }
  return result;
}

beforeEach(() => {
  state.locations.mockReset().mockResolvedValue([]);
  state.catalog.mockReset().mockResolvedValue([]);
  state.save.mockReset().mockResolvedValue({ id: "synthetic-saved-item" });
  state.success.mockReset();
  state.error.mockReset();
  state.planLimit.mockReset().mockReturnValue(false);
  saved.mockReset();
  changed.mockReset();
  // Restored inert DOM shims support installed Radix size/focus code only;
  // they are not measurements, real geometry, keyboard traversal or AT proof.
  Object.defineProperty(Element.prototype, "scrollIntoView", {
    configurable: true,
    value: vi.fn(),
  });
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
});
afterEach(() => {
  cleanup();
  for (const queryClient of clients.splice(0)) queryClient.clear();
  vi.unstubAllGlobals();
  if (scrollDescriptor)
    Object.defineProperty(Element.prototype, "scrollIntoView", scrollDescriptor);
  else Reflect.deleteProperty(Element.prototype, "scrollIntoView");
  vi.restoreAllMocks();
});

// Actual React, QueryClient, private-read/security/data helpers and installed
// Dialog/Label/Select/Switch/Button/Input/Textarea execute. Only Auth, server
// transports and external toast/plan-feedback boundaries are synthetic.
// These contracts do not prove browser focus/keyboard/AT/native behavior,
// server persistence, authorization or complete A16 acceptance.
describe("inventory editor accessible relationships", () => {
  it.each([
    { name: "Add New Inventory Item", editing: null },
    { name: "Edit Inventory Item", editing: item() },
  ])("names and describes the real Radix dialog for $name", async ({ name, editing }) => {
    show({ editing });
    const content = await screen.findByRole("dialog", { name });
    expect(content).toHaveAccessibleName(name);
    expect(content).toHaveAccessibleDescription(description);
    const titleId = content.getAttribute("aria-labelledby");
    const descriptionId = content.getAttribute("aria-describedby");
    expect(titleId).toBeTruthy();
    expect(descriptionId).toBeTruthy();
    const title = titleId ? document.getElementById(titleId) : null;
    const detail = descriptionId ? document.getElementById(descriptionId) : null;
    expect(title).toBe(within(content).getByRole("heading", { name, level: 2 }));
    expect(detail).toHaveTextContent(description);
    expect(detail?.tagName).toBe("P");
  });

  it.each(sections)("associates every actual Field label with its control in %s", (name) => {
    show();
    section(name);
    const ids = sectionIds(name);
    expect(ids).toHaveLength(fieldsBySection[name].length);
    expect(new Set(ids).size).toBe(ids.length);
    if (name === "Basic Info") {
      expect(associated("Item Name *")).toBeInstanceOf(HTMLInputElement);
      expect(associated("Main Category *")).toHaveAttribute("role", "combobox");
      expect(associated("Description")).toBeInstanceOf(HTMLTextAreaElement);
    }
    if (name === "Pricing") {
      expect(associated("Cost Per Unit")).toHaveAttribute("readonly");
      expect(associated("Total Inventory Value")).toHaveAttribute("readonly");
    }
    if (name === "Additional") expect(associated("Notes")).toBeInstanceOf(HTMLTextAreaElement);
    expect(state.save).not.toHaveBeenCalled();
  });

  it("keeps the same subcategory association when real taxonomy changes Select to Input and back", async () => {
    const view = show();
    const original = associated("Sub-category");
    expect(original).toHaveAttribute("role", "combobox");
    const originalId = original.id;
    view.rerenderForm({ businessKind: "dealership" });
    const custom = associated("Sub-category");
    expect(custom).toBeInstanceOf(HTMLInputElement);
    expect(custom.id).toBe(originalId);
    fireEvent.change(custom, { target: { value: "Custom synthetic subcategory" } });
    expect(custom).toHaveValue("Custom synthetic subcategory");
    view.rerenderForm({ businessKind: "repair_shop" });
    const preset = associated("Sub-category");
    expect(preset).toHaveAttribute("role", "combobox");
    expect(preset.id).toBe(originalId);
    await choose(preset, "Air");
    expect(associated("Sub-category")).toHaveTextContent("Air");
    await choose(associated("Main Category *"), "Parts");
    expect(associated("Sub-category").id).toBe(originalId);
    expect(associated("Sub-category")).toHaveTextContent("Select subcategory");
  });

  it("retains real labels and disabled redaction without making restricted cost controls editable", () => {
    show({
      editing: item({ cost_restricted: true, cost: null, supplier: null, markup_percentage: null }),
    });
    const supplier = associated("Supplier");
    expect(supplier).toBeDisabled();
    expect(supplier).toHaveValue("");
    expect(supplier).toHaveAttribute("placeholder", "Visible to owners and managers only");
    section("Pricing");
    for (const name of ["Total Cost (All Units)", "Markup Percentage"]) {
      const control = associated(name);
      expect(control).toBeDisabled();
      expect(control).toHaveValue(null);
      expect(control).toHaveAttribute("placeholder", "Visible to owners and managers only");
    }
    expect(associated("Sell Price Per Unit")).toBeEnabled();
    expect(state.save).not.toHaveBeenCalled();
  });

  it("retains all forty-two Field and three switch IDs through section cycles and same-instance rerender", () => {
    const view = show();
    const original = collectIds();
    expect(Object.keys(original)).toHaveLength(45);
    expect(new Set(Object.values(original)).size).toBe(45);
    view.rerenderForm({ onSaved: () => {} });
    expect(collectIds()).toEqual(original);
    expect(state.save).not.toHaveBeenCalled();
  });

  it.each(["Basic Info", "Inventory", "Details", "Tax & Fees"] as const)(
    "gives two actual modal instances disjoint %s IDs while respecting the lower hidden dialog",
    async (name) => {
      const queryClient = client();
      const props: Props = {
        open: true,
        onOpenChange: changed,
        onSaved: saved,
        businessId,
        businessKind: "repair_shop",
        editing: item(),
      };
      const ui = (second: boolean) => (
        <QueryClientProvider client={queryClient}>
          <InventoryItemFormDialog key="first" {...props} />
          {second && (
            <InventoryItemFormDialog
              key="second"
              {...props}
              businessId="synthetic-second-business"
              editing={item({ id: "synthetic-second-item" })}
            />
          )}
        </QueryClientProvider>
      );
      const view = render(ui(false));
      const first = dialog();
      section(name, first);
      const firstIds = sectionIds(name, first);
      const toggle = switches.find((entry) => entry.section === name);
      if (toggle) firstIds.push(switchControl(toggle.name, first).id);
      view.rerender(ui(true));
      await waitFor(() => {
        expect(screen.getAllByRole("dialog", { hidden: true })).toHaveLength(2);
        expect(screen.getAllByRole("dialog")).toHaveLength(1);
        expect(first.closest('[aria-hidden="true"]')).not.toBeNull();
      });
      const second = dialog();
      expect(second).not.toBe(first);
      expect(screen.getAllByRole("dialog")).toEqual([second]);
      expect(first.closest('[aria-hidden="true"]')).not.toBeNull();
      // The lower real modal is hidden by Radix. Inspect its native for/control
      // relationships without pretending it currently has an exposed name.
      expect(sectionIds(name, first, false)).toEqual(
        firstIds.slice(0, fieldsBySection[name].length),
      );
      section(name, second);
      const secondIds = sectionIds(name, second);
      if (toggle) {
        expect(switchControl(toggle.name, first, false).id).toBe(firstIds[firstIds.length - 1]);
        secondIds.push(switchControl(toggle.name, second).id);
      }
      expect(new Set([...firstIds, ...secondIds]).size).toBe(firstIds.length + secondIds.length);
      expect(state.save).not.toHaveBeenCalled();
    },
  );

  it.each(switches)(
    "names and activates the real $name switch through its associated label",
    ({ section: tab, name, initial }) => {
      show();
      section(tab);
      const control = switchControl(name);
      const id = control.id;
      expect(control).toHaveAttribute("aria-checked", String(initial));
      const label = Array.from(dialog().querySelectorAll("label")).find(
        (node) => node.htmlFor === id,
      );
      expect(label).toBeDefined();
      if (!label) throw new Error("Missing real switch label");
      fireEvent.click(label);
      expect(switchControl(name)).toHaveAttribute("aria-checked", String(!initial));
      section("Basic Info");
      section(tab);
      expect(switchControl(name).id).toBe(id);
      expect(switchControl(name)).toHaveAttribute("aria-checked", String(!initial));
      expect(state.save).not.toHaveBeenCalled();
    },
  );

  it("names repeated web-link controls by one-based row and preserves edit, type and remove callbacks", async () => {
    show();
    section("Additional");
    fireEvent.click(screen.getByRole("button", { name: "Add link" }));
    fireEvent.click(screen.getByRole("button", { name: "Add link" }));
    for (const number of [1, 2]) {
      expect(screen.getByRole("combobox", { name: `Web link ${number} type` })).toHaveAttribute(
        "aria-label",
        `Web link ${number} type`,
      );
      expect(screen.getByRole("textbox", { name: `Web link ${number} label` })).toHaveAttribute(
        "aria-label",
        `Web link ${number} label`,
      );
      expect(screen.getByRole("textbox", { name: `Web link ${number} URL` })).toHaveAttribute(
        "aria-label",
        `Web link ${number} URL`,
      );
      expect(screen.getByRole("button", { name: `Remove web link ${number}` })).toHaveAttribute(
        "aria-label",
        `Remove web link ${number}`,
      );
    }
    fireEvent.change(screen.getByRole("textbox", { name: "Web link 1 label" }), {
      target: { value: "First synthetic label" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "Web link 2 label" }), {
      target: { value: "Second synthetic label" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "Web link 2 URL" }), {
      target: { value: "https://example.invalid/manual" },
    });
    await choose(screen.getByRole("combobox", { name: "Web link 2 type" }), "Manual (PDF)");
    fireEvent.click(screen.getByRole("button", { name: "Remove web link 1" }));
    expect(screen.queryByRole("textbox", { name: "Web link 2 label" })).not.toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Web link 1 label" })).toHaveValue(
      "Second synthetic label",
    );
    expect(screen.getByRole("textbox", { name: "Web link 1 URL" })).toHaveValue(
      "https://example.invalid/manual",
    );
    expect(screen.getByRole("combobox", { name: "Web link 1 type" })).toHaveTextContent(
      "Manual (PDF)",
    );
    expect(screen.getAllByRole("button", { name: /^Remove web link / })).toHaveLength(1);
    expect(state.save).not.toHaveBeenCalled();
  });

  it("uses named real fields, selects and switches without changing the selected save fields or Notes", async () => {
    show();
    fireEvent.change(associated("Item Name *"), {
      target: { value: "Updated synthetic inventory" },
    });
    fireEvent.change(associated("SKU / Part Number"), { target: { value: "UPDATED-SKU" } });
    await choose(associated("Status"), "Inactive");
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    fireEvent.change(associated("Total Cost (All Units)"), { target: { value: "135.5" } });
    fireEvent.change(associated("Sell Price Per Unit"), { target: { value: "48.25" } });
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    fireEvent.change(associated("Current Quantity"), { target: { value: "2.5" } });
    fireEvent.click(switchControl("Show in network stock feed"));
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    fireEvent.click(switchControl("Universal Part (fits multiple vehicles)"));
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    fireEvent.click(switchControl("Tax Exempt Item"));
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    const notes = "  Synthetic Notes\nSecond line 🔧\n";
    fireEvent.change(associated("Notes"), { target: { value: notes } });
    fireEvent.click(screen.getByRole("button", { name: "Previous" }));
    expect(switchControl("Tax Exempt Item")).toHaveAttribute("aria-checked", "true");
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(associated("Notes")).toHaveValue(notes);
    fireEvent.click(screen.getByRole("button", { name: "Update Item" }));
    await waitFor(() => expect(state.save).toHaveBeenCalledTimes(1));
    expect(state.save.mock.calls[0][0]).toMatchObject({
      data: {
        id: "synthetic-accessibility-item",
        businessId,
        name: "Updated synthetic inventory",
        sku: "UPDATED-SKU",
        cost: 135.5,
        price: 48.25,
        qty_on_hand: 2.5,
        network_visible: false,
        extra: { status: "inactive", universal_part: true, tax_exempt: true, notes },
      },
    });
    await waitFor(() => expect(saved).toHaveBeenCalled());
    expect(changed).toHaveBeenLastCalledWith(false);
    expect(state.success).toHaveBeenLastCalledWith("Item updated");
    expect(state.error).not.toHaveBeenCalled();
  });
});
