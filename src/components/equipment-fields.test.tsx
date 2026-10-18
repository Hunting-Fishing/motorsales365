// @vitest-environment jsdom
import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EquipmentFields } from "./equipment-fields";
import {
  CategoryAttributesEditor,
  CATEGORY_ATTR_KEYS,
} from "./listings/category-attributes-editor";
import { CategoryFilters, type CategoryFilterValue } from "./browse/category-filters";

const mocks = vi.hoisted(() => ({ read: vi.fn() }));
vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock("@/lib/equipment-catalog.functions", () => ({ getEquipmentCatalog: mocks.read }));
const catalog = {
  brands: [
    { id: "caterpillar", name: "Caterpillar" },
    { id: "komatsu", name: "Komatsu" },
  ],
  attachments: [
    { id: "bucket", name: "Bucket" },
    { id: "fork", name: "Fork" },
    { id: "hammer", name: "Hammer" },
  ],
};
type Values = Parameters<typeof EquipmentFields>[0]["value"];
const clients: QueryClient[] = [];
let observed: Values;
function mount(initial: Values = {}, mode: "editor" | "filter" | "fields" = "fields") {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false, refetchOnWindowFocus: false, refetchOnReconnect: false },
    },
  });
  clients.push(client);
  function Form() {
    const [value, setValue] = useState(initial);
    observed = value;
    if (mode === "editor")
      return <CategoryAttributesEditor category="equipment" value={value} onChange={setValue} />;
    if (mode === "filter")
      return (
        <CategoryFilters
          category="equipment"
          value={value as CategoryFilterValue}
          onChange={setValue}
        />
      );
    return <EquipmentFields value={value} onChange={setValue} />;
  }
  return {
    client,
    ...render(
      <QueryClientProvider client={client}>
        <Form />
      </QueryClientProvider>,
    ),
  };
}
async function ready() {
  await waitFor(() =>
    expect((screen.getByRole("combobox", { name: "Brand" }) as HTMLSelectElement).disabled).toBe(
      false,
    ),
  );
}
beforeEach(() => {
  mocks.read.mockReset();
  mocks.read.mockResolvedValue(catalog);
});
afterEach(() => {
  cleanup();
  for (const client of clients.splice(0)) client.clear();
});

describe("equipment catalogue fields", () => {
  it("uses an abortable anonymous catalogue read and real labelled native controls", async () => {
    const { client } = mount();
    await ready();
    expect(mocks.read).toHaveBeenCalledTimes(1);
    expect(mocks.read.mock.calls[0][0].signal).toBeInstanceOf(AbortSignal);
    const query = client.getQueryCache().getAll()[0];
    expect(query.queryKey[0]).toBe("public-equipment-catalog");
    expect(query.options).toMatchObject({
      staleTime: 0,
      gcTime: 0,
      retry: false,
      refetchOnMount: "always",
      structuralSharing: false,
    });
    expect(screen.getByRole("spinbutton", { name: "Load/lifting capacity (t)" })).toBeTruthy();
    expect(screen.getByRole("spinbutton", { name: "Operating hours" })).toBeTruthy();
    expect(screen.getByRole("combobox", { name: "Fuel type" })).toBeTruthy();
    expect(screen.getByRole("group", { name: "Attachments" })).toBeTruthy();
    expect(
      within(screen.getByRole("combobox", { name: "Brand" }))
        .getAllByRole("option")
        .map((option) => option.textContent),
    ).toEqual(["Select brand", "Caterpillar", "Komatsu"]);
  });

  it("writes independent tonnes/hours/fuel/brand/multiple attachments while retaining old values", async () => {
    const legacy = {
      hours: "1200",
      attachment_type: "bucket, fork",
      brand: "Old brand",
      operating_weight_tons: "12",
      custom: "preserve",
    };
    mount(legacy, "editor");
    await ready();
    expect(observed).toEqual(legacy);
    expect(screen.getByText(/old capacity\/hours field: 1200 \(unit unconfirmed\)/)).toBeTruthy();
    fireEvent.change(screen.getByRole("spinbutton", { name: "Load/lifting capacity (t)" }), {
      target: { value: "5.5" },
    });
    fireEvent.change(screen.getByRole("spinbutton", { name: "Operating hours" }), {
      target: { value: "1500" },
    });
    fireEvent.change(screen.getByRole("combobox", { name: "Fuel type" }), {
      target: { value: "diesel" },
    });
    fireEvent.change(screen.getByRole("combobox", { name: "Brand" }), {
      target: { value: "Komatsu" },
    });
    fireEvent.click(screen.getByRole("checkbox", { name: "Bucket" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Fork" }));
    expect(observed).toEqual({
      ...legacy,
      capacity_tonnes: 5.5,
      operating_hours: 1500,
      fuel: "diesel",
      brand: "Komatsu",
      attachments: ["Bucket", "Fork"],
    });
    fireEvent.click(screen.getByRole("checkbox", { name: "Bucket" }));
    expect(observed.attachments).toEqual(["Fork"]);
    fireEvent.click(screen.getByRole("checkbox", { name: "Fork" }));
    expect(observed.attachments).toBeUndefined();
    expect(CATEGORY_ATTR_KEYS.equipment).toEqual([
      "equipment_type",
      "brand",
      "hours",
      "operating_weight_tons",
      "attachment_type",
      "capacity_tonnes",
      "operating_hours",
      "attachments",
      "fuel",
      "rental_or_sale",
      "with_operator",
      "inspection_available",
      "registered_owner",
      "deed_chain_available",
    ]);
  });

  it("offers only capacity Max and separate hours Max in actual equipment filters, keeping old URL filters", async () => {
    const legacy = {
      hours_min: "10",
      hours_max: "1200",
      brand: "cat",
      attachment_type: "fork",
      equipment_type: "loader",
    };
    mount(legacy, "filter");
    await ready();
    fireEvent.change(
      screen.getByRole("spinbutton", { name: "Maximum load/lifting capacity (t)" }),
      { target: { value: "8" } },
    );
    fireEvent.change(screen.getByRole("spinbutton", { name: "Maximum operating hours" }), {
      target: { value: "2000" },
    });
    fireEvent.change(screen.getByRole("combobox", { name: "Brand" }), {
      target: { value: "Caterpillar" },
    });
    fireEvent.click(screen.getByRole("checkbox", { name: "Bucket" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Hammer" }));
    expect(observed).toEqual({
      ...legacy,
      capacity_tonnes_max: "8",
      operating_hours_max: "2000",
      equipment_brand: "Caterpillar",
      attachments: ["Bucket", "Hammer"],
    });
    expect(screen.queryByRole("spinbutton", { name: /minimum.*capacity/i })).toBeNull();
    expect(screen.getByText(/Matches all selected attachments/)).toBeTruthy();
    expect(screen.getByText(/Legacy equipment filters remain active/)).toBeTruthy();
  });

  it.each(["capacity_tonnes", "operating_hours"])(
    "retains zero, clears blank and refuses negative %s",
    async (key) => {
      mount();
      await ready();
      const input = screen.getByRole("spinbutton", {
        name: key === "capacity_tonnes" ? "Load/lifting capacity (t)" : "Operating hours",
      });
      fireEvent.change(input, { target: { value: "0" } });
      expect(observed[key]).toBe(0);
      fireEvent.change(input, { target: { value: "-1" } });
      expect(observed[key]).toBe(0);
      fireEvent.change(input, { target: { value: "" } });
      expect(observed[key]).toBeUndefined();
    },
  );

  it("distinguishes pending, failed, retry and genuine empty catalogue with no static fallback", async () => {
    let rejectRead!: (reason: Error) => void;
    mocks.read.mockReturnValueOnce(
      new Promise((_, reject) => {
        rejectRead = reject;
      }),
    );
    mount({ brand: "Existing" });
    expect(screen.getByRole("status").textContent).toContain("Loading");
    expect((screen.getByRole("combobox", { name: "Brand" }) as HTMLSelectElement).disabled).toBe(
      true,
    );
    await act(async () => rejectRead(new Error("private provider text")));
    expect(await screen.findByText("Equipment catalogue could not be loaded.")).toBeTruthy();
    expect(screen.queryByText("private provider text")).toBeNull();
    mocks.read.mockResolvedValueOnce({ brands: [], attachments: [] });
    fireEvent.click(screen.getByRole("button", { name: "Retry equipment catalogue" }));
    await ready();
    expect(screen.getByText("No active brands are available in the catalogue.")).toBeTruthy();
    expect(screen.getByText("No active attachments are available in the catalogue.")).toBeTruthy();
    expect(screen.queryByRole("checkbox")).toBeNull();
    expect(observed.brand).toBe("Existing");
  });

  it("masks old options during a new read and restores only the new catalogue", async () => {
    const { client } = mount();
    await ready();
    let resolveRead!: (value: typeof catalog) => void;
    mocks.read.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveRead = resolve;
      }),
    );
    await act(async () => {
      void client.invalidateQueries({ queryKey: ["public-equipment-catalog"] });
    });
    await waitFor(() =>
      expect((screen.getByRole("combobox", { name: "Brand" }) as HTMLSelectElement).disabled).toBe(
        true,
      ),
    );
    expect(screen.queryByRole("checkbox", { name: "Bucket" })).toBeNull();
    await act(async () => resolveRead({ ...catalog, attachments: [catalog.attachments[2]] }));
    await ready();
    expect(screen.queryByRole("checkbox", { name: "Bucket" })).toBeNull();
    expect(screen.getByRole("checkbox", { name: "Hammer" })).toBeTruthy();
  });

  it("retires captured catalogue callbacks on refresh, changed form values and unmount", async () => {
    const { client, unmount } = mount();
    await ready();
    function capture(element: Element) {
      const key = Object.keys(element).find((key) => key.startsWith("__reactProps$"));
      if (!key) throw new Error("Missing synthetic React event boundary");
      return (
        element as unknown as Record<
          string,
          { onChange: (event: { target: { value: string; checked: boolean } }) => void }
        >
      )[key].onChange;
    }
    const oldBrand = capture(screen.getByRole("combobox", { name: "Brand" }));
    const oldBucket = capture(screen.getByRole("checkbox", { name: "Bucket" }));
    fireEvent.change(screen.getByRole("spinbutton", { name: "Operating hours" }), {
      target: { value: "10" },
    });
    act(() => oldBrand({ target: { value: "Caterpillar", checked: true } }));
    expect(observed).toEqual({ operating_hours: 10 });
    const freshBrand = capture(screen.getByRole("combobox", { name: "Brand" }));
    let resolveRead!: (value: typeof catalog) => void;
    mocks.read.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveRead = resolve;
      }),
    );
    await act(async () => {
      void client.invalidateQueries({ queryKey: ["public-equipment-catalog"] });
    });
    act(() => {
      freshBrand({ target: { value: "Caterpillar", checked: true } });
      oldBucket({ target: { value: "Bucket", checked: true } });
    });
    expect(observed).toEqual({ operating_hours: 10 });
    await act(async () => resolveRead({ ...catalog, brands: [], attachments: [] }));
    await ready();
    unmount();
    act(() => freshBrand({ target: { value: "Komatsu", checked: true } }));
    expect(observed).toEqual({ operating_hours: 10 });
  });

  it("preserves unknown names, permits explicit removal, and does not split legacy attachment text", async () => {
    mount({ brand: "Unknown", attachments: ["Old attachment"], attachment_type: "bucket, fork" });
    await ready();
    expect(observed.attachments).toEqual(["Old attachment"]);
    expect((screen.getByRole("checkbox", { name: "Bucket" }) as HTMLInputElement).checked).toBe(
      false,
    );
    fireEvent.click(screen.getByRole("button", { name: "Remove Old attachment" }));
    expect(observed.attachments).toBeUndefined();
    expect(observed.attachment_type).toBe("bucket, fork");
  });

  it("preserves malformed attachment data until explicit clear without crashing", async () => {
    mount({ attachments: [42] as unknown as string[] });
    await ready();
    expect(screen.getByText(/Unrecognized attachment data is preserved/)).toBeTruthy();
    expect(observed.attachments).toEqual([42]);
    fireEvent.click(screen.getByRole("button", { name: "Clear attachment data" }));
    expect(observed.attachments).toBeUndefined();
  });

  it("does not request the equipment catalogue in another category", () => {
    render(<CategoryAttributesEditor category="boat" value={{}} onChange={vi.fn()} />);
    expect(mocks.read).not.toHaveBeenCalled();
    expect(screen.queryByRole("group", { name: "Attachments" })).toBeNull();
  });
});
