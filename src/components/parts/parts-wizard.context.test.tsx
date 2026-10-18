import React, { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { PartsWizard } from "./parts-wizard";

type Context = { make: string; model: string; year: string };
type VehicleData = {
  make: string | null;
  model: string | null;
  year: number | null;
  systems: string[];
  partKeys: string[];
};
type SearchInput = {
  data: VehicleData & {
    oemPreference: "any" | "oem" | "aftermarket";
    partNumber: string | null;
    limit: number;
  };
};
type SuggestInput = { data: VehicleData & { partLabels: string[]; limit: number } };
type SearchListing = { id: string; title: string; match_score?: number };
type Suggestion = {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  category: string;
  base_price_php: number | null;
  photo_url: string | null;
};
type Badge = { label: string; tone: string } | null;

const state = vi.hoisted(() => ({
  navigate: vi.fn(),
  search: vi.fn<(input: SearchInput) => Promise<{ listings: SearchListing[] }>>(),
  suggest: vi.fn<(input: SuggestInput) => Promise<{ suggestions: Suggestion[] }>>(),
  unexpectedBrowse: vi.fn(() => {
    throw new Error("The wizard must not invoke browseUsedParts.");
  }),
}));

vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => state.navigate,
  Link: ({ children, to }: { children: React.ReactNode; to: string }) => (
    <a href={to}>{children}</a>
  ),
}));
vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
// This replaces the complete server-function module; no actual client/server
// import, SDK, environment, provider request or writer executes in this suite.
vi.mock("@/lib/parts-search.functions", () => ({
  searchUsedParts: state.search,
  suggestCatalogParts: state.suggest,
  browseUsedParts: state.unexpectedBrowse,
}));
vi.mock("@/components/listing-card", () => ({
  ListingCard: ({ listing, matchBadge }: { listing: SearchListing; matchBadge: Badge }) => (
    <article aria-label={listing.title}>
      <span>{listing.title}</span>
      <output aria-label="Match badge">{matchBadge?.label}</output>
    </article>
  ),
}));
vi.mock("@/components/form-feedback", () => ({
  FormFeedbackLink: ({ formId }: { formId: string }) => (
    <span data-testid="feedback-form">{formId}</span>
  ),
}));

const blank: Context = { make: "", model: "", year: "" };
const toyota: Context = { make: "Toyota", model: "Vios", year: "2023" };
const wuling: Context = { make: "Wuling", model: "Confero", year: "2023" };

function show(onContextChange = vi.fn<(context: Context) => void>()) {
  return { ...render(<PartsWizard onContextChange={onContextChange} />), onContextChange };
}
function yearSelect() {
  return screen.getByRole("combobox", { name: "Year" }) as HTMLSelectElement;
}
function makeSelect() {
  return screen.getByRole("combobox", { name: "Make" }) as HTMLSelectElement;
}
function modelSelect() {
  return screen.getByRole("combobox", { name: "Model" }) as HTMLSelectElement;
}
function selectVehicle(context: Context) {
  fireEvent.change(yearSelect(), { target: { value: context.year } });
  fireEvent.change(makeSelect(), { target: { value: context.make } });
  if (context.make) fireEvent.change(modelSelect(), { target: { value: context.model } });
}
function next() {
  fireEvent.click(screen.getByRole("button", { name: "Next" }));
}
function back() {
  fireEvent.click(screen.getByRole("button", { name: "Back" }));
}
function openParts() {
  next();
  expect(screen.getByRole("heading", { name: "Which system?" })).toBeInTheDocument();
  next();
  expect(screen.getByRole("heading", { name: "Which part(s)?" })).toBeInTheDocument();
}
function expectVehicle(context: Context) {
  expect(yearSelect()).toHaveValue(context.year);
  expect(makeSelect()).toHaveValue(context.make);
  expect(modelSelect()).toHaveValue(context.model);
}
function changeMakeAndExpectCurrent(
  observer: ReturnType<typeof vi.fn<(context: Context) => void>>,
  make: string,
  year: string,
) {
  const before = observer.mock.calls.length;
  fireEvent.change(makeSelect(), { target: { value: make } });
  const emitted = observer.mock.calls.slice(before).map(([context]) => context);
  expect(emitted.length).toBeGreaterThan(0);
  for (const context of emitted) expect(context).toEqual({ make, model: "", year });
  expectVehicle({ make, model: "", year });
  if (make) expect(modelSelect()).toBeEnabled();
  else expect(modelSelect()).toBeDisabled();
}
function baseData(context: Context): VehicleData {
  return {
    make: context.make || null,
    model: context.model || null,
    year: context.year ? Number(context.year) : null,
    systems: [],
    partKeys: [],
  };
}
function expectReads(
  data: VehicleData,
  options: {
    oemPreference?: "any" | "oem" | "aftermarket";
    partNumber?: string | null;
    partLabels?: string[];
  } = {},
) {
  expect(state.search).toHaveBeenLastCalledWith({
    data: {
      ...data,
      oemPreference: options.oemPreference ?? "any",
      partNumber: options.partNumber ?? null,
      limit: 60,
    },
  });
  expect(state.suggest).toHaveBeenLastCalledWith({
    data: { ...data, partLabels: options.partLabels ?? [], limit: 6 },
  });
}
async function findParts() {
  fireEvent.click(screen.getByRole("button", { name: "Find parts" }));
  await screen.findByRole("heading", { name: "0 matches" });
}
function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((accept) => {
    resolve = accept;
  });
  return { promise, resolve };
}

beforeEach(() => {
  state.navigate.mockReset();
  state.search.mockReset().mockResolvedValue({ listings: [] });
  state.suggest.mockReset().mockResolvedValue({ suggestions: [] });
  state.unexpectedBrowse.mockClear();
});
afterEach(() => {
  cleanup();
  expect(state.unexpectedBrowse).not.toHaveBeenCalled();
  vi.restoreAllMocks();
});

// The actual wizard, native selects, vehicle/parts catalogues, Button and Input
// execute in synthetic DOM. Callback payloads, not a once-only/StrictMode
// callback contract, are asserted. This is not browser, native, provider,
// authoritative fitment/year-fact or complete A08 acceptance evidence.
describe("PartsWizard vehicle context", () => {
  it("starts with broad native vehicle fields and performs no reads while selecting", () => {
    show();
    expectVehicle(blank);
    expect(modelSelect()).toBeDisabled();
    expect(screen.getAllByRole("combobox")).toHaveLength(3);
    selectVehicle(toyota);
    expectVehicle(toyota);
    expect(state.search).not.toHaveBeenCalled();
    expect(state.suggest).not.toHaveBeenCalled();
    expect(state.navigate).not.toHaveBeenCalled();
  });

  it.each([
    { label: "empty to new make", initial: { ...blank, year: "2023" }, target: "Wuling" },
    { label: "different make with an old model", initial: toyota, target: "Wuling" },
    { label: "make to empty", initial: toyota, target: "" },
    { label: "same make with an old model", initial: toyota, target: "Toyota" },
  ])("publishes only current make and cleared model for $label", ({ initial, target }) => {
    const view = show();
    selectVehicle(initial);
    changeMakeAndExpectCurrent(view.onContextChange, target, "2023");
    expect(state.search).not.toHaveBeenCalled();
    expect(state.suggest).not.toHaveBeenCalled();
  });

  it("does not restore old make or model context through observed A to B to A changes", () => {
    const view = show();
    selectVehicle(toyota);
    changeMakeAndExpectCurrent(view.onContextChange, "Wuling", "2023");
    fireEvent.change(modelSelect(), { target: { value: "Confero" } });
    expect(view.onContextChange).toHaveBeenLastCalledWith(wuling);
    changeMakeAndExpectCurrent(view.onContextChange, "Toyota", "2023");
    fireEvent.change(modelSelect(), { target: { value: "Wigo" } });
    expect(view.onContextChange).toHaveBeenLastCalledWith({ ...toyota, model: "Wigo" });
  });

  it("uses the committed new make for subsequent model and string-year callbacks", () => {
    const view = show();
    selectVehicle(toyota);
    changeMakeAndExpectCurrent(view.onContextChange, "Wuling", "2023");
    fireEvent.change(modelSelect(), { target: { value: "Confero S" } });
    expect(view.onContextChange).toHaveBeenLastCalledWith({ ...wuling, model: "Confero S" });
    fireEvent.change(yearSelect(), { target: { value: "2022" } });
    expect(view.onContextChange).toHaveBeenLastCalledWith({
      make: "Wuling",
      model: "Confero S",
      year: "2022",
    });
    fireEvent.change(yearSelect(), { target: { value: "" } });
    expect(view.onContextChange).toHaveBeenLastCalledWith({
      make: "Wuling",
      model: "Confero S",
      year: "",
    });
  });

  it("keeps an actual parent context consumer aligned with the committed native selection", () => {
    function Consumer() {
      const [context, setContext] = useState<Context>(blank);
      return (
        <>
          <PartsWizard onContextChange={setContext} />
          <output data-testid="published-context">{JSON.stringify(context)}</output>
        </>
      );
    }
    render(<Consumer />);
    selectVehicle(toyota);
    fireEvent.change(makeSelect(), { target: { value: "Wuling" } });
    const expected = { ...wuling, model: "" };
    expectVehicle(expected);
    expect(screen.getByTestId("published-context").textContent).toBe(JSON.stringify(expected));
  });

  it("continues to support selection without an optional context callback", () => {
    render(<PartsWizard />);
    selectVehicle(toyota);
    fireEvent.change(makeSelect(), { target: { value: "Wuling" } });
    fireEvent.change(modelSelect(), { target: { value: "Confero" } });
    expectVehicle(wuling);
  });
});

describe("PartsWizard retained requests and steps", () => {
  it.each([
    { label: "blank vehicle", context: blank },
    { label: "year only", context: { ...blank, year: "2023" } },
    { label: "make only", context: { ...blank, make: "Wuling" } },
    { label: "complete vehicle", context: wuling },
  ])("retains exact null, numeric-year and empty-array DTOs for $label", async ({ context }) => {
    show();
    selectVehicle(context);
    openParts();
    await findParts();
    expectReads(baseData(context));
    expect(state.search).toHaveBeenCalledTimes(1);
    expect(state.suggest).toHaveBeenCalledTimes(1);
    expect(screen.getByText("No listings yet that match.")).toBeInTheDocument();
    expect(screen.queryByTestId("feedback-form")).not.toBeInTheDocument();
  });

  it.each(["oem", "aftermarket"] as const)(
    "retains %s, raw part number, selection arrays and catalogue-ordered part labels",
    async (oemPreference) => {
      show();
      selectVehicle(wuling);
      next();
      fireEvent.click(screen.getByRole("button", { name: "Fuel System" }));
      fireEvent.click(screen.getByRole("button", { name: "Engine" }));
      next();
      fireEvent.click(screen.getByRole("button", { name: "Fuel pump" }));
      fireEvent.click(screen.getByRole("button", { name: "Cylinder head" }));
      fireEvent.click(screen.getByRole("button", { name: "Engine assembly (long block)" }));
      fireEvent.click(screen.getByRole("button", { name: oemPreference }));
      const partNumber = "  90919-01247 / raw  ";
      fireEvent.change(screen.getByPlaceholderText("e.g. 90919-01247"), {
        target: { value: partNumber },
      });
      await findParts();
      expectReads(
        {
          ...baseData(wuling),
          systems: ["fuel", "engine"],
          partKeys: ["fuel_pump", "cylinder_head", "engine_assembly"],
        },
        {
          oemPreference,
          partNumber,
          partLabels: ["Engine assembly (long block)", "Cylinder head", "Fuel pump"],
        },
      );
    },
  );

  it("retains vehicle, system, part and preference drafts when stepping back and forward", async () => {
    const view = show();
    selectVehicle(wuling);
    next();
    fireEvent.click(screen.getByRole("button", { name: "Engine" }));
    next();
    expect(screen.queryByRole("button", { name: "Fuel pump" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Cylinder head" }));
    fireEvent.click(screen.getByRole("button", { name: "oem" }));
    fireEvent.change(screen.getByPlaceholderText("e.g. 90919-01247"), {
      target: { value: " raw-number " },
    });
    expect(screen.getByTestId("feedback-form")).toHaveTextContent("parts-wizard");
    const beforeBack = view.onContextChange.mock.calls.length;
    back();
    expect(screen.getByRole("button", { name: "Engine" })).toHaveClass("bg-primary");
    back();
    expectVehicle(wuling);
    expect(view.onContextChange.mock.calls.slice(beforeBack)).toEqual([]);
    next();
    next();
    expect(screen.getByRole("button", { name: "Cylinder head" })).toHaveClass("bg-primary");
    expect(screen.getByRole("button", { name: "oem" })).toHaveClass("bg-primary");
    expect(screen.getByPlaceholderText("e.g. 90919-01247")).toHaveValue(" raw-number ");
    await findParts();
    expectReads(
      { ...baseData(wuling), systems: ["engine"], partKeys: ["cylinder_head"] },
      { oemPreference: "oem", partNumber: " raw-number ", partLabels: ["Cylinder head"] },
    );
  });

  it("waits for both original reads and disables the visible search button while pending", async () => {
    const search = deferred<{ listings: SearchListing[] }>();
    const suggestions = deferred<{ suggestions: Suggestion[] }>();
    state.search.mockReturnValueOnce(search.promise);
    state.suggest.mockReturnValueOnce(suggestions.promise);
    show();
    selectVehicle(wuling);
    openParts();
    fireEvent.click(screen.getByRole("button", { name: "Find parts" }));
    const pending = screen.getByRole("button", { name: "Searching…" });
    expect(pending).toBeDisabled();
    fireEvent.click(pending);
    expect(state.search).toHaveBeenCalledTimes(1);
    expect(state.suggest).toHaveBeenCalledTimes(1);
    expectReads(baseData(wuling));
    await act(async () => {
      search.resolve({ listings: [] });
      await search.promise;
    });
    expect(screen.getByRole("button", { name: "Searching…" })).toBeDisabled();
    expect(screen.queryByRole("heading", { name: "0 matches" })).not.toBeInTheDocument();
    await act(async () => {
      suggestions.resolve({ suggestions: [] });
      await suggestions.promise;
    });
    expect(await screen.findByRole("heading", { name: "0 matches" })).toBeInTheDocument();
  });

  it("starts over with vehicle retained and all systems, parts, OEM and part-number choices cleared", async () => {
    const view = show();
    selectVehicle(wuling);
    next();
    fireEvent.click(screen.getByRole("button", { name: "Engine" }));
    next();
    fireEvent.click(screen.getByRole("button", { name: "Cylinder head" }));
    fireEvent.click(screen.getByRole("button", { name: "aftermarket" }));
    fireEvent.change(screen.getByPlaceholderText("e.g. 90919-01247"), {
      target: { value: "old-part" },
    });
    await findParts();
    const beforeRestart = view.onContextChange.mock.calls.length;
    fireEvent.click(screen.getByRole("button", { name: "New search" }));
    expectVehicle(wuling);
    expect(view.onContextChange.mock.calls.slice(beforeRestart)).toEqual([]);
    expect(screen.queryByRole("heading", { name: "0 matches" })).not.toBeInTheDocument();
    next();
    expect(screen.getByRole("button", { name: "Engine" })).not.toHaveClass("bg-primary");
    next();
    expect(screen.getByRole("button", { name: "Fuel pump" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cylinder head" })).not.toHaveClass("bg-primary");
    expect(screen.getByRole("button", { name: "any" })).toHaveClass("bg-primary");
    expect(screen.getByPlaceholderText("e.g. 90919-01247")).toHaveValue("");
    await findParts();
    expectReads(baseData(wuling));
    expect(state.search).toHaveBeenCalledTimes(2);
    expect(state.suggest).toHaveBeenCalledTimes(2);
  });

  it("preserves the wanted-ad prefill with string year and the original unsanitized draft fields", async () => {
    show();
    selectVehicle(wuling);
    next();
    fireEvent.click(screen.getByRole("button", { name: "Engine" }));
    next();
    fireEvent.click(screen.getByRole("button", { name: "Cylinder head" }));
    fireEvent.click(screen.getByRole("button", { name: "oem" }));
    fireEvent.change(screen.getByPlaceholderText("e.g. 90919-01247"), {
      target: { value: " raw-part " },
    });
    await findParts();
    fireEvent.click(screen.getByRole("button", { name: "Post a wanted ad" }));
    expect(state.navigate).toHaveBeenLastCalledWith({
      to: "/wanted",
      search: {
        prefill: JSON.stringify({
          year: "2023",
          make: "Wuling",
          model: "Confero",
          systems: ["engine"],
          partKeys: ["cylinder_head"],
          partNumber: " raw-part ",
          oemPref: "oem",
        }),
      },
    });
  });

  it("uses the new make consistently in callback, request, result context and match badge", async () => {
    state.search.mockResolvedValue({
      listings: [{ id: "synthetic-part", title: "Synthetic matching part", match_score: 3 }],
    });
    state.suggest.mockResolvedValue({
      suggestions: [
        {
          id: "synthetic-catalogue",
          slug: "synthetic-catalogue",
          title: "Synthetic catalogue reference",
          description: null,
          category: "engine",
          base_price_php: 1200,
          photo_url: null,
        },
      ],
    });
    const view = show();
    selectVehicle(toyota);
    changeMakeAndExpectCurrent(view.onContextChange, "Wuling", "2023");
    fireEvent.change(modelSelect(), { target: { value: "Confero" } });
    expect(view.onContextChange).toHaveBeenLastCalledWith(wuling);
    openParts();
    fireEvent.click(screen.getByRole("button", { name: "Find parts" }));
    await screen.findByRole("heading", { name: "1 match" });
    expectReads(baseData(wuling));
    expect(screen.getByText("2023 Wuling Confero")).toBeInTheDocument();
    const card = screen.getByRole("article", { name: "Synthetic matching part" });
    expect(within(card).getByText("Exact fit • 2023 Wuling Confero")).toBeInTheDocument();
    expect(screen.getByText("Synthetic catalogue reference")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Post a wanted ad" })).not.toBeInTheDocument();
    await waitFor(() => expect(state.search).toHaveBeenCalledTimes(1));
  });
});
