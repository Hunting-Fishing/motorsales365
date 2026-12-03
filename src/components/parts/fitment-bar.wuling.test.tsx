import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { CAR_MAKES } from "@/data/vehicles";
import { FitmentBar } from "./fitment-bar";

type Ymm = { make: string; model: string; year: string };
const state = vi.hoisted(() => ({ navigate: vi.fn() }));
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => state.navigate }));

const storageKey = "365_parts_ymm";
const expectedModels = Object.freeze([
  "Hongguang",
  "Hongguang Mini EV",
  "Bingo",
  "Bingo S",
  "Almaz",
  "Air EV",
  "Cloud EV",
  "Cortez",
  "Starlight",
  "Xingguang",
  "Confero",
  "Confero S",
  "Formo",
  "Alvez",
  "Almaz Hybrid",
  "Almaz RS",
  "Mini EV Macaron",
  "Mini EV Cabrio",
]);
const formerlyHidden = Object.freeze(expectedModels.slice(10));
let precedingStorage: string | null = null;

function show(onContextChange = vi.fn<(context: Ymm) => void>()) {
  return { ...render(<FitmentBar onContextChange={onContextChange} />), onContextChange };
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
function optionValues(select: HTMLSelectElement) {
  return Array.from(select.options, (option) => option.value);
}
function selectContext(model: string, year = "2023"): Ymm {
  fireEvent.change(yearSelect(), { target: { value: year } });
  fireEvent.change(makeSelect(), { target: { value: "Wuling" } });
  fireEvent.change(modelSelect(), { target: { value: model } });
  return { make: "Wuling", model, year };
}
function expectStored(context: Ymm) {
  expect(sessionStorage.getItem(storageKey)).toBe(JSON.stringify(context));
}
function expectSearch(context: Ymm) {
  expect(state.navigate).toHaveBeenLastCalledWith({
    to: "/parts/search",
    search: {
      mk: context.make || undefined,
      md: context.model || undefined,
      yr: context.year ? Number(context.year) : undefined,
    },
  });
}

beforeEach(() => {
  precedingStorage = sessionStorage.getItem(storageKey);
  sessionStorage.removeItem(storageKey);
  state.navigate.mockReset();
});
afterEach(() => {
  cleanup();
  if (precedingStorage === null) sessionStorage.removeItem(storageKey);
  else sessionStorage.setItem(storageKey, precedingStorage);
  vi.restoreAllMocks();
});

// Only useNavigate is mocked. FitmentBar, real CAR_MAKES, native selects,
// Button/Input and synthetic-DOM sessionStorage execute unchanged. No actual
// browser/native/device/VIN decoder/fitment/year-fact/release proof follows.
// Callback assertions deliberately require payloads, not once-only counts or
// a new StrictMode contract: the existing callback lives inside an updater.
describe("FitmentBar Wuling catalogue consumer", () => {
  it("renders one raw Wuling make and the exact stable eighteen-model native options", () => {
    show();
    expect(CAR_MAKES.filter((entry) => entry.make === "Wuling")).toHaveLength(1);
    expect(within(makeSelect()).getAllByRole("option", { name: "Wuling" })).toHaveLength(1);
    expect(modelSelect()).toBeDisabled();
    expect(optionValues(modelSelect())).toEqual([""]);
    fireEvent.change(makeSelect(), { target: { value: "Wuling" } });
    expect(modelSelect()).toBeEnabled();
    expect(optionValues(modelSelect())).toEqual(["", ...expectedModels]);
    expect(new Set(optionValues(modelSelect())).size).toBe(19);
  });

  it.each(expectedModels)(
    "selects exact %s and preserves callback, string-year storage and numeric search DTO",
    (model) => {
      const view = show();
      const context = selectContext(model);
      expect(yearSelect()).toHaveValue("2023");
      expect(makeSelect()).toHaveValue("Wuling");
      expect(modelSelect()).toHaveValue(model);
      expect(modelSelect().selectedOptions[0].value).toBe(model);
      expect(view.onContextChange).toHaveBeenLastCalledWith(context);
      expectStored(context);
      fireEvent.click(screen.getByRole("button", { name: "Search" }));
      expectSearch(context);
    },
  );

  it("retains the existing raw, not year-filtered, make/model picker behavior", () => {
    const view = show();
    const context = selectContext("Almaz Hybrid", "2001");
    expect(within(makeSelect()).getAllByRole("option", { name: "Wuling" })).toHaveLength(1);
    expect(optionValues(modelSelect())).toEqual(["", ...expectedModels]);
    expect(modelSelect()).toHaveValue("Almaz Hybrid");
    expect(view.onContextChange).toHaveBeenLastCalledWith(context);
    expectStored(context);
    // This is unchanged picker behavior, not a claim that the model existed in 2001.
  });

  it.each(formerlyHidden)(
    "hydrates and remounts the stored second-only model %s without rewriting its string",
    async (model) => {
      const context = { make: "Wuling", model, year: "2021" };
      sessionStorage.setItem(storageKey, JSON.stringify(context));
      const first = show();
      await waitFor(() => expect(modelSelect()).toHaveValue(model));
      expect(yearSelect()).toHaveValue("2021");
      expect(first.onContextChange).toHaveBeenLastCalledWith(context);
      expectStored(context);
      first.unmount();
      const second = show();
      await waitFor(() => expect(modelSelect()).toHaveValue(model));
      expect(optionValues(modelSelect())).toEqual(["", ...expectedModels]);
      expect(second.onContextChange).toHaveBeenLastCalledWith(context);
      expectStored(context);
      fireEvent.click(screen.getByRole("button", { name: "Search" }));
      expectSearch(context);
    },
  );

  it.each([
    ["same", "Wuling", "Confero"],
    ["different", "Toyota", ""],
    ["empty", "", ""],
  ] as const)(
    "preserves the existing %s-make model-clearing rule while retaining year",
    (_label, make, model) => {
      const view = show();
      selectContext("Confero");
      fireEvent.change(makeSelect(), { target: { value: make } });
      const expected = { make, model, year: "2023" };
      expect(makeSelect()).toHaveValue(make);
      expect(modelSelect()).toHaveValue(model);
      expect(yearSelect()).toHaveValue("2023");
      expect(view.onContextChange).toHaveBeenLastCalledWith(expected);
      expectStored(expected);
      if (!make) {
        expect(modelSelect()).toBeDisabled();
        expect(optionValues(modelSelect())).toEqual([""]);
      } else expect(modelSelect()).toBeEnabled();
      fireEvent.click(screen.getByRole("button", { name: "Search" }));
      expectSearch(expected);
    },
  );

  it("does not restore an old model when a different make is selected and Wuling is selected again", () => {
    const view = show();
    selectContext("Mini EV Cabrio");
    fireEvent.change(makeSelect(), { target: { value: "Toyota" } });
    fireEvent.change(makeSelect(), { target: { value: "Wuling" } });
    expect(modelSelect()).toHaveValue("");
    expect(optionValues(modelSelect())).toEqual(["", ...expectedModels]);
    const context = { make: "Wuling", model: "", year: "2023" };
    expect(view.onContextChange).toHaveBeenLastCalledWith(context);
    expectStored(context);
  });

  it("does not navigate for a completely blank vehicle search", () => {
    show();
    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    expect(state.navigate).not.toHaveBeenCalled();
    expect(yearSelect()).toHaveValue("");
    expect(makeSelect()).toHaveValue("");
    expect(modelSelect()).toHaveValue("");
  });

  it.each([
    ["make only", { make: "Wuling", model: "", year: "" }],
    ["year only", { make: "", model: "", year: "2023" }],
    ["make and model", { make: "Wuling", model: "Confero S", year: "" }],
  ] as const)(
    "retains %s partial-search callback/storage and undefined search fields",
    (_label, context) => {
      const view = show();
      if (context.year) fireEvent.change(yearSelect(), { target: { value: context.year } });
      if (context.make) fireEvent.change(makeSelect(), { target: { value: context.make } });
      if (context.model) fireEvent.change(modelSelect(), { target: { value: context.model } });
      expect(view.onContextChange).toHaveBeenLastCalledWith(context);
      expectStored(context);
      fireEvent.click(screen.getByRole("button", { name: "Search" }));
      expectSearch(context);
    },
  );

  it.each(["button", "Enter"])(
    "preserves existing VIN trim/uppercase navigation through %s without asserting decoder validity",
    (method) => {
      show();
      fireEvent.click(screen.getByRole("button", { name: "By VIN" }));
      const input = screen.getByPlaceholderText("Enter 17-character VIN");
      fireEvent.change(input, { target: { value: " ab12-xy " } });
      if (method === "button") fireEvent.click(screen.getByRole("button", { name: "Decode VIN" }));
      else fireEvent.keyDown(input, { key: "Enter" });
      expect(state.navigate).toHaveBeenLastCalledWith({
        to: "/parts/search",
        search: { vin: "AB12-XY" },
      });
      expect(input).toHaveValue(" ab12-xy ");
      expect(sessionStorage.getItem(storageKey)).toBeNull();
    },
  );

  it.each(["button", "Enter"])(
    "preserves existing part-number trim/case and navigation through %s",
    (method) => {
      show();
      fireEvent.click(screen.getByRole("button", { name: "Part number" }));
      const input = screen.getByPlaceholderText(
        "OEM or aftermarket part number (e.g. 90915-YZZD4)",
      );
      fireEvent.change(input, { target: { value: "  abc-123x  " } });
      if (method === "button") fireEvent.click(screen.getByRole("button", { name: "Find part" }));
      else fireEvent.keyDown(input, { key: "Enter" });
      expect(state.navigate).toHaveBeenLastCalledWith({
        to: "/parts/search",
        search: { q: "abc-123x" },
      });
      expect(input).toHaveValue("  abc-123x  ");
      expect(sessionStorage.getItem(storageKey)).toBeNull();
    },
  );

  it("does not navigate for whitespace-only VIN or part-number input", () => {
    show();
    fireEvent.click(screen.getByRole("button", { name: "By VIN" }));
    const vin = screen.getByPlaceholderText("Enter 17-character VIN");
    fireEvent.change(vin, { target: { value: "   " } });
    fireEvent.click(screen.getByRole("button", { name: "Decode VIN" }));
    fireEvent.keyDown(vin, { key: "Enter" });
    fireEvent.click(screen.getByRole("button", { name: "Part number" }));
    const pn = screen.getByPlaceholderText("OEM or aftermarket part number (e.g. 90915-YZZD4)");
    fireEvent.change(pn, { target: { value: "   " } });
    fireEvent.click(screen.getByRole("button", { name: "Find part" }));
    fireEvent.keyDown(pn, { key: "Enter" });
    expect(state.navigate).not.toHaveBeenCalled();
  });

  it("retains each existing tab's local inputs and YMM context without navigation or storage rewrites", () => {
    const view = show();
    const context = selectContext("Mini EV Macaron");
    fireEvent.click(screen.getByRole("button", { name: "By VIN" }));
    fireEvent.change(screen.getByPlaceholderText("Enter 17-character VIN"), {
      target: { value: " ab12 " },
    });
    fireEvent.click(screen.getByRole("button", { name: "Part number" }));
    fireEvent.change(
      screen.getByPlaceholderText("OEM or aftermarket part number (e.g. 90915-YZZD4)"),
      { target: { value: " pn-9 " } },
    );
    fireEvent.click(screen.getByRole("button", { name: "By Vehicle" }));
    expect(screen.getByRole("button", { name: "By Vehicle" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(makeSelect()).toHaveValue("Wuling");
    expect(modelSelect()).toHaveValue("Mini EV Macaron");
    expect(yearSelect()).toHaveValue("2023");
    fireEvent.click(screen.getByRole("button", { name: "By VIN" }));
    expect(screen.getByPlaceholderText("Enter 17-character VIN")).toHaveValue(" ab12 ");
    fireEvent.click(screen.getByRole("button", { name: "Part number" }));
    expect(
      screen.getByPlaceholderText("OEM or aftermarket part number (e.g. 90915-YZZD4)"),
    ).toHaveValue(" pn-9 ");
    expect(view.onContextChange).toHaveBeenLastCalledWith(context);
    expectStored(context);
    expect(state.navigate).not.toHaveBeenCalled();
  });
});
